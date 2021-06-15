import { MikroORM } from "@mikro-orm/core";
import { EntityManager } from "@mikro-orm/postgresql";
import { addDays, isWithinInterval } from "date-fns";
import { inject, injectable } from "inversify";
import { Player } from "../../models/db/Player/Player.type";
import { IDateTimeService } from "../DateTime/DateTimeService";
import { ILogService } from "../Log/LogService";
import { IScrimService } from "../Scrim/ScrimService";
import { TYPES } from "../types";
import { IEligibilityDataService } from "./EligibilityDataService";
import { EligibilityData } from "../../models/db/EligibilityData/EligibilityData.type";
import { IPlayerService } from "../Player/PlayerService";

export interface IEligibilityService {
    requiredScrimPoints: number;

    draftLockCutoffTimestamp: Date;

    getPlayedWithCounts(playerId: number, asOf?: Date): Promise<Array<IPlayedWithCounts>>;

    getModifiedScrimPoints(scrimId: number, playerId: number): Promise<number>;

    getCutoffDate(date?: Date): Promise<Date>;

    getScrimPoints(player: Player, date?: Date): Promise<number>;

    getLapseDate(player: Player): Promise<string>;

    isEligible(player: Player, date?: Date): Promise<boolean>;

    /**
     * @param addPoints Additional points to be added to the player's total, used in the EligibilityData event subscriber because mikroorm won't include the result that is being operated on when selecting.
     */
    isEligibleAtLeastOnceWithinInterval(
        player: Player,
        startDate: Date,
        endDate?: Date,
        options?: IsEligibleAtLeastOnceWithinIntervalOpts
    ): Promise<boolean>;
}

export type IsEligibleAtLeastOnceWithinIntervalOpts =
    | {
          addPoints?: EligibilityData[];
      }
    | undefined;

@injectable()
export class EligibilityService implements IEligibilityService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.DateTimeService) dts: IDateTimeService;
    @inject(TYPES.ScrimService) ss: IScrimService;
    @inject(TYPES.EligibilityDataService) eds: IEligibilityDataService;
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.PlayerService) ps: IPlayerService;

    // config table?
    requiredScrimPoints = 30;

    // TODO: this shouldn't be hard-coded
    // this date is April 8th, 12pm Eastern, the draft lock for Season 12
    draftLockCutoffTimestamp = new Date(1617897600000);

    /**
     * Return the number of players from a scrim a player has already seen.
     *
     * TODO: The cutoff date for scrims is weird, not as simple as "30 days ago".
     * Scrims are invalid as of the Monday following the scrim's 30th day on record.
     * This is because we want to group together when players' eligibility points are vacated,
     * so that nobody is ever shocked by a mid-week ineligibility case.
     */
    async getPlayedWithCounts(playerId: number, asOf = new Date()): Promise<Array<IPlayedWithCounts>> {
        const pwc = (await (this.orm.em as EntityManager).execute(`
        SELECT COUNT(DISTINCT s.id),
                psc2.player_id AS PlayedWith
            FROM PLAYER_STATS_CORE PSC
            INNER JOIN series_replay sr on sr.id = PSC.replay_id
            INNER JOIN series se on se.id = sr.series_id
            INNER JOIN scrim s on se.scrim_id = s.id
            INNER JOIN player_stats_core psc2 on psc2.replay_id = sr.id AND psc2.player_id <> PSC.player_id
            WHERE psc.player_id = ${playerId}
                AND S.CREATED_AT > '${addDays(asOf, -30).toISOString()}'
            GROUP BY psc2.player_id
            HAVING COUNT(DISTINCT s.ID) > 1
        `)) as Array<IPlayedWithCounts>;
        return pwc;
    }

    async getModifiedScrimPoints(scrimId: number, playerId: number): Promise<number> {
        const scrim = await this.ss.getScrimById(scrimId);
        const pwc = await this.getPlayedWithCounts(playerId);

        let count = 0;
        for (const player of await this.ss.getPlayersFromScrim(scrimId)) {
            if (pwc.find(e => e.playedwith === player.id)) {
                count++;
            }
        }

        // -10% for each player you've already played with
        const modValue = scrim.baseScrimPoints * (1 - count / 10);
        // Scrims are always worth at least 1 point
        if (Math.floor(modValue) < 1) {
            return 1;
        }
        return Math.floor(modValue);
    }

    async getCutoffDate(date: Date = new Date()): Promise<Date> {
        const cutoffDate = await this.dts.getPreviousMondayForDate(date, false);
        cutoffDate.setDate(cutoffDate.getDate() - 30);
        return cutoffDate;
    }

    async getScrimPoints(player: Player, date: Date = new Date()): Promise<number> {
        const cutoff = await this.getCutoffDate(date);
        const eds = await this.eds.getEligibilityDatas({
            player: player.id,
            created_at: {
                $gt: cutoff,
            },
        });

        return eds.map(e => e.scrimPoints).reduce((a, b) => a + b, 0);
    }

    async getLapseDate(player: Player): Promise<string> {
        const cutoffDateTuple = await this.eds.getCutoffDateForPlayer(player.id, await this.getCutoffDate());
        if (!cutoffDateTuple.length) {
            return "Ineligible";
        }
        const [lapseDate] = cutoffDateTuple;

        return lapseDate.toLocaleDateString("en-US", {
            month: "2-digit",
            day: "2-digit",
            year: "2-digit",
        });
    }

    // TODO: implement this
    async isEligible(player: Player, date?: Date): Promise<boolean> {
        return this.isEligibleAtLeastOnceWithinInterval(
            player,
            await this.getCutoffDate(date ?? new Date()),
            date ?? new Date()
        );
    }

    // I did this because I only wanted to need to query the database one time,
    // rather than once per eds
    async isEligibleAtLeastOnceWithinInterval(
        player: Player,
        startDate: Date,
        endDate: Date = new Date(),
        options?: IsEligibleAtLeastOnceWithinIntervalOpts,
        premierCheck?: boolean
    ): Promise<boolean> {
        // get eligibility data within the given period (inclusive)
        // We need to check if they were eligible at any point during this period, which means we must include datas starting at the cutoff date for this player
        // i.e. If I am eli gible right now, and I run this function with a start date of yesterday and today, but haven't scrimmed since last week, we must use the cutoff date to properly include those values.
        const adjustedStartDate = addDays(startDate, -30);

        if (!premierCheck && (await this.ps.wasPlayerPremierLeagueInInterval(player, startDate, endDate))) {
            /*
                If a player was in PL in this interval, and they have been eligible at any point in the season, they are eligible because PL + 1 eligibility = good to go
             */
            const result = await this.isEligibleAtLeastOnceWithinInterval(
                player,
                this.draftLockCutoffTimestamp,
                new Date(),
                options,
                true
            );
            // If the start of our interval is after the draftLockCutoffTimestamp, then the interval we are checking falls fully into the interval we just checked, meaning we can use that result if it is false.
            if (result || startDate.getTime() > this.draftLockCutoffTimestamp.getTime()) {
                return result;
            }
        }

        const eds = (
            await this.eds.getEligibilityDatas({
                player: player.id,
                created_at: {
                    $gte: adjustedStartDate,
                    $lte: endDate,
                },
            })
        ).sort((a, b) => a.created_at.getTime() - b.created_at.getTime());

        if (options?.addPoints) {
            eds.push(...options.addPoints);
        }

        const playerSuspensions = await this.ps.getSuspensionsForPlayerInInterval(player, startDate, endDate);
        const suspendedEdIds: number[] = [];
        const playerSuspended = (ed: EligibilityData) => {
            // Use memo to reduce time cost
            if (suspendedEdIds.includes(ed.id)) return true;
            const isSuspended = playerSuspensions.some(ps =>
                isWithinInterval(ed.created_at, {
                    start: ps.from,
                    end: ps.to,
                })
            );
            if (isSuspended) suspendedEdIds.push(ed.id);
            return isSuspended;
        };

        for (let i = 0; i < eds.length; i++) {
            const ed = eds[i];
            // If there are no more elements after current, then ed must be at least 30 scrim points or the player was not eligible
            if (i + 1 >= eds.length) return ed.scrimPoints >= 30 && !playerSuspended(ed);

            // Iterate through all remaining elements of eds that are within 30 days of ed
            const stopTime = addDays(ed.created_at, 30);
            // Running total
            let sum = ed.scrimPoints;

            for (let j = i + 1; j < eds.length && eds[j].created_at.getTime() <= stopTime.getTime(); j++) {
                const ed2 = eds[j];

                sum += ed2.scrimPoints;
                if (sum >= 30 && !playerSuspended(ed2)) {
                    return true;
                }
            }
        }
        return false;
    }
}

export interface IPlayedWithCounts {
    count: number;
    playedwith: number;
}
