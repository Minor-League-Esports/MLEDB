import {inject, injectable} from "inversify";
import {Season} from "../../models/db/Season/Season.type";
import {SeasonInput, SeasonQuery} from "../../models/db/Season/Season.inputs";
import {TYPES} from "../types";
import {MikroORM} from "@mikro-orm/core";



export interface ISeasonService {
    getAllSeason(populate?: boolean): Promise<Array<Season>>;

    getSeasonByNumber(seasonNumber: number, populate?: boolean): Promise<Season>;

    getSeasons(query: SeasonQuery, populate?: boolean): Promise<Array<Season>>;

    createSeason(data: SeasonInput): Promise<Season>;

    updateSeason(data: SeasonInput, seasonNumber: number): Promise<Season>;

    getCurrentSeason(): Promise<Season | undefined>;
}

@injectable()
export class SeasonService implements ISeasonService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllSeason(populate?: boolean): Promise<Array<Season>> {
        return this.orm.em.find(Season, {}, {populate});
    }

    async getSeasonByNumber(seasonNumber: number, populate?: boolean): Promise<Season> {
        return this.orm.em.findOneOrFail(Season, {seasonNumber}, {populate});
    }

    async getSeasons(query: SeasonQuery, populate?: boolean): Promise<Array<Season>> {
        return this.orm.em.find(Season, <any>query, {populate});
    }

    async createSeason(data: SeasonInput): Promise<Season> {
        const playerStats = new Season(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async updateSeason(data: SeasonInput, seasonNumber: number): Promise<Season> {
        let playerStats = await this.orm.em.findOneOrFail(Season, {seasonNumber});
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
    /** Returns season where (end_date > now or end_date is null) or undefined.
     * Also used in RosterLockService */
    async getCurrentSeason(): Promise<Season | undefined> {
        const now = new Date();
        const queryBuilder = await this.orm.em.findOne(Season, {$or: [
            {"end_date >": now},
            {"end_date": null}
        ]});
        if (queryBuilder) {
            if (await queryBuilder.startDate < now)
            {
                return queryBuilder;
            }
        } else {
            return undefined;
        }
    }
        
}
