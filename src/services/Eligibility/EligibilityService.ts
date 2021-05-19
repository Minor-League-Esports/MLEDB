import {MikroORM} from "@mikro-orm/core";
import {EntityManager} from "@mikro-orm/postgresql";
import {addDays, isWithinInterval} from "date-fns";
import {inject, injectable} from "inversify";
import {League} from "../../models/db/Enums/League";
import {Player} from "../../models/db/Player/Player.type";
import {IDateTimeService} from "../DateTime/DateTimeService";
import {ILogService} from "../Log/LogService";
import {IScrimService} from "../Scrim/ScrimService";
import {TYPES} from "../types";
import {IEligibilityDataService} from "./EligibilityDataService";
import {EligibilityData} from "../../models/db/EligibilityData/EligibilityData.type";
import {IPlayerService} from "../Player/PlayerService";

export interface IEligibilityService {
    requiredScrimPoints: number;

    draftLockCutoffTimestamp: Date;

    getPlayedWithCounts(playerId: number): Promise<Array<IPlayedWithCounts>>;

    getModifiedScrimPoints(scrimId: number, playerId: number): Promise<number>;

    getCutoffDate(date?: Date): Promise<Date>;

    getScrimPoints(player: Player, date?: Date): Promise<number>;

    getLapseDate(player:Player): Promise<string>;
    
    isEligible(player: Player, date?: Date): Promise<boolean>;

    /**
     *
     * @param addPoints Additional points to be added to the player's total, used in the EligibilityData event subscriber because mikroorm won't include the result that is being operated on when selecting.
     */
    isEligibleAtLeastOnceWithinInterval(player: Player, startDate: Date, endDate?: Date, addPoints?: EligibilityData[]): Promise<boolean>;
}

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
     * 
     * TODO: It may be helpful to be able to run this query as of a specified date, rather than always using CURRENT_DATE
     */
    async getPlayedWithCounts(playerId: number): Promise<Array<IPlayedWithCounts>> {
        const pwc = await (this.orm.em as EntityManager).execute(`
        SELECT COUNT(DISTINCT s.id),
                psc2.player_id AS PlayedWith
            FROM PLAYER_STATS_CORE PSC
            INNER JOIN series_replay sr on sr.id = PSC.replay_id
            INNER JOIN series se on se.id = sr.series_id
            INNER JOIN scrim s on se.scrim_id = s.id
            INNER JOIN player_stats_core psc2 on psc2.replay_id = sr.id AND psc2.player_id <> PSC.player_id
            WHERE psc.player_id = ${playerId}
                AND S.CREATED_AT > CURRENT_DATE - INTERVAL '30' DAY
            GROUP BY psc2.player_id
            HAVING COUNT(DISTINCT s.ID) > 1
        `) as Array<IPlayedWithCounts>;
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
        const modValue = scrim.baseScrimPoints * (1 - (count / 10));
        // Scrims are always worth at least 1 point
        return Math.floor(modValue) || 1;
    }

    /**
     * TODO: Currently this, returns a date that is 30 days before last Monday.
     * This function is pretty dumb but I'm leaving it for now so I can revisit later.
     */
    async getCutoffDate(date: Date = new Date()): Promise<Date> {
        const cutoffDate = await this.dts.getPreviousMondayForDate(date, false);
        cutoffDate.setDate(cutoffDate.getDate() - 30);
        return cutoffDate;
    }

    async getScrimPoints(player: Player, date: Date = new Date()): Promise<number> {
        const cutoff = await this.getCutoffDate(date);
        const eds = (await this.eds.getEligibilityDatas({
            player: player.id,
            created_at: {
                "$gt": cutoff
            }
        }
        ));

        return eds.map(e => e.scrimPoints).reduce((a, b) => a + b, 0);
    }

    async getLapseDate(player:Player): Promise<string>{ //TODO: create interface that would have EDS for the eligibility period as well as the Lapse Date
        const currentlyIneligible = await this.getScrimPoints(player) < this.requiredScrimPoints;
        if (currentlyIneligible){
            return "*Currently Ineligible*";
        }

        const [lapseDate] = await this.eds.getCutoffDateForPlayer(player.id, await this.getCutoffDate());

        return lapseDate.toLocaleDateString("en-US", {month:"2-digit", day: "2-digit", year: "2-digit"});
    }
    
    // TODO: implement this
    async isEligible(player: Player, date?: Date): Promise<boolean> {
        // PL eligibility doesn't matter, if the player is PL just return true
        if(player.league === League.PREMIER){
            return true;
        }
        return await this.getScrimPoints(player) >= 30 && !player.suspended;
        // in all other leagues, if the player has 30 or more scrim points then they are elligible
    }

    // I did this because I only wanted to need to query the database one time,
    // rather than once per eds
    async isEligibleAtLeastOnceWithinInterval(player: Player, startDate: Date, endDate: Date = new Date(), addPoints?: EligibilityData[]): Promise<boolean> {
        // get eligibility data within the given period (inclusive)
        // We need to check if they were eligible at any point during this period, which means we must include datas starting at the cutoff date for this player
        // i.e. If I am eligible right now, and I run this function with a start date of yesterday and today, but haven't scrimmed since last week, we must use the cutoff date to properly include those values.
        const adjustedStartDate = await this.getCutoffDate(startDate);
        const eds = (await this.eds.getEligibilityDatas({
            player: player.id,
            created_at: {
                $gte: adjustedStartDate,
                $lte: endDate
            }
        })).sort((a,b) => a.created_at.getTime() - b.created_at.getTime());

        if(addPoints) {
            eds.push(...addPoints);
        }

        const playerSuspensions = await this.ps.getSuspensionsForPlayerInInterval(player, startDate, endDate);
        const suspendedEdIds: number[] = [];
        const playerSuspended = (d: Date) => playerSuspensions.some(ps => isWithinInterval(d, {start: ps.from, end: ps.to}));

        for(let i=0; i<eds.length; i++){
            const ed = eds[i];
            // If there are no more elements after current, then ed must be at least 30 scrim points or the player was not eligible
            if(i+1 >= eds.length) return ed.scrimPoints >= 30;

            // Iterate through all remaining elements of eds that are within 30 days of ed
            const stopTime = addDays(ed.created_at, 30);
            // Running total
            let sum = ed.scrimPoints;

            // Use memo to reduce time cost
            if(suspendedEdIds.includes(ed.id) || playerSuspended(ed.created_at)) {
                if(!suspendedEdIds.includes(ed.id)) {
                    suspendedEdIds.push(ed.id);
                }
                // Player cannot be eligible here, which gets fucky

            }

            for(let j=i+1; j<eds.length && eds[j].created_at.getTime() <= stopTime.getTime(); j++) {
                const ed2 = eds[j];
                if(suspendedEdIds.includes(ed2.id) || playerSuspended(ed2.created_at)) {
                    if(!suspendedEdIds.includes(ed2.id)) {
                        suspendedEdIds.push(ed2.id);
                    }
                    // Player cannot be eligible here, which gets fucky
                }
                sum += ed2.scrimPoints;
                if (sum >= 30) {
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
