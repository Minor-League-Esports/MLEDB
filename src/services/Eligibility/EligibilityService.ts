import {MikroORM} from "@mikro-orm/core";
import {EntityManager} from "@mikro-orm/postgresql";
import {inject, injectable} from "inversify";
import {League} from "../../models/db/Enums/League";
import {Player} from "../../models/db/Player/Player.type";
import {ILogService} from "../Log/LogService";
import {IScrimService} from "../Scrim/ScrimService";
import {TYPES} from "../types";
import {IEligibilityDataService} from "./EligibilityDataService";

export interface IEligibilityService {
    getPlayedWithCounts(playerId: number): Promise<Array<IPlayedWithCounts>>;

    getModifiedScrimPoints(scrimId: number, playerId: number): Promise<number>;

    getCutoffDate(date?: Date): Promise<Date>;

    getScrimPoints(player: Player): Promise<number>;

    getLapseDate(player:Player): Promise<string>;
    
    isEligible(player: Player): Promise<boolean>;
}

@injectable()
export class EligibilityService implements IEligibilityService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.ScrimService) ss: IScrimService;
    @inject(TYPES.EligibilityDataService) eds: IEligibilityDataService;
    @inject(TYPES.LogService) ls: ILogService;
    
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
        const lastMonday = (d: Date) => {
            const day = d.getDay();
            const diff = d.getDate() - day + (day == 0 ? -6 : 1); // adjust when day is sunday
            return new Date(d.setDate(diff));
        };

        const cutoffDate = lastMonday(date);
        cutoffDate.setDate(cutoffDate.getDate() - 30);
        return cutoffDate;
    }

    async getScrimPoints(player: Player): Promise<number> {
        const cutoff = await this.getCutoffDate();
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
        const currentlyIneligible = await this.getScrimPoints(player) < 30;
        if (currentlyIneligible){
            return "*Currently Ineligible*";
        }
        const cutoff = await this.getCutoffDate();

        const eds = (await this.eds.getEligibilityDatas({
            player: player.id,
            created_at : {$gt:cutoff}
        })).filter(e => e.created_at > cutoff).sort((a, b) => {
            return b.created_at.getTime() - a.created_at.getTime();
        });

        let sp = 0;
        let lastScrimIndex = -1;

        while (sp < 30){
            sp += eds[++lastScrimIndex].scrimPoints;
        }

        const lastEligibleScrimDate = eds[lastScrimIndex].created_at;

        const lapseDate = new Date(lastEligibleScrimDate.setDate(lastEligibleScrimDate.getDate() + 30));

        return lapseDate.toLocaleDateString("en-US", {month:"2-digit", day: "2-digit", year: "2-digit"});
    }
    
    // TODO: implement this
    async isEligible(player: Player): Promise<boolean> {
        // PL eligibility doesn't matter, if the player is PL just return true
        if(player.league === League.PREMIER){
            return true;
        }
        // in all other leagues, if the player has 30 or more scrim points then they are elligible
        return await this.getScrimPoints(player) >= 30;
    }
}

export interface IPlayedWithCounts {
    count: number;
    playedwith: number;
}
