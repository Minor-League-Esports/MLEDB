import {MikroORM} from "@mikro-orm/core";
import {EntityManager} from "@mikro-orm/postgresql";
import {inject, injectable} from "inversify";
import {EligibilityData} from "../../models/db/EligibilityData/EligibilityData.type";
import {ScrimType} from "../../models/db/Enums/ScrimType";
import {Scrim} from "../../models/db/Scrim/Scrim.type";
import {IScrimService} from "../Scrim/ScrimService";
import {ISeriesService} from "../Series/SeriesService";
import {TYPES} from "../types";

export type BatchScrimPoints = Map<number, number>

export interface IEligibilityService {
    getScrimPointsBaseValue(scrim: Scrim): Promise<number>;

    getPlayedWithCounts(playerId: number): Promise<Array<IPlayedWithCounts>>;

    getScrimValue(scrimId: number, playerId: number): Promise<number>;

    getCutoffDate(date?: Date): Promise<Date>;

    createEligibilityDatas(scrimId: number): Promise<Array<EligibilityData>>;
}

@injectable()
export class EligibilityService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.ScrimService) scrimService: IScrimService;
    @inject(TYPES.SeriesService) seriesService: ISeriesService;
    
    async getScrimPointsBaseValue(scrim: Scrim): Promise<number> {
        switch (scrim.type) {
            case ScrimType.ROUND_ROBIN:
                return 6;

            case ScrimType.BEST_OF:
            default:
                return 5;
        }
    }
    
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

    async getScrimValue(scrimId: number, playerId: number): Promise<number> {
        const scrim = await this.scrimService.getScrimById(scrimId);
        const players = await this.scrimService.getPlayersFromScrim(scrimId);
        const pwc = await this.getPlayedWithCounts(playerId);
        let count = 0;
        for (const player of players) {
            if (pwc.find(e => e.playedwith === player.id)) {
                count++;
            }
        }

        // -10% for each player you've already played with
        const modValue = (await this.getScrimPointsBaseValue(scrim)) * (1 - (count / 10));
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

    async createEligibilityDatas(scrimId: number): Promise<Array<EligibilityData>> {
        const scrim = await this.scrimService.getScrimById(scrimId);
        const players = await this.scrimService.getPlayersFromScrim(scrim.id);
        const eligibilityDatas: Array<EligibilityData> = [];
        for (const player of players) {
            const scrimPoints = await this.getScrimValue(scrim.id, player.id);
            const eligibilityData = new EligibilityData({
                player: player.id,
                scrim: scrim.id,
                scrimPoints: scrimPoints
            });
            eligibilityDatas.push(eligibilityData);
        }
        return eligibilityDatas;
    }
}

export interface IPlayedWithCounts {
    count: number;
    playedwith: number;
}
