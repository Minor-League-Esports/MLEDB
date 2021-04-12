import {inject, injectable} from "inversify";
import {Season} from "../../models/db/Season/Season.type";
import {SeasonInput, SeasonQuery} from "../../models/db/Season/Season.inputs";
import {TYPES} from "../types";
import {MikroORM, Populate} from "@mikro-orm/core";



export interface ISeasonService {
    getAllSeason(populate?: Populate<Season>): Promise<Array<Season>>;

    getSeasonByNumber(seasonNumber: number, populate?: Populate<Season>): Promise<Season>;

    getSeasons(query: SeasonQuery, populate?: Populate<Season>): Promise<Array<Season>>;

    createSeason(data: SeasonInput): Promise<Season>;

    updateSeason(data: SeasonInput, seasonNumber: number): Promise<Season>;

    getCurrentSeason(): Promise<Season | undefined>;

    getUpcomingSeason(): Promise<Season | undefined>;

    getWeek(date: Date): Promise<number>;
}

@injectable()
export class SeasonService implements ISeasonService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllSeason(populate = false): Promise<Array<Season>> {
        return this.orm.em.find(Season, {}, {populate});
    }

    async getSeasonByNumber(seasonNumber: number, populate = false): Promise<Season> {
        return this.orm.em.findOneOrFail(Season, {seasonNumber}, {populate});
    }

    async getSeasons(query: SeasonQuery, populate = false): Promise<Array<Season>> {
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
    /**
     * Returns season where (start_data < now and (end_date > now or end_date is null)) or undefined.
     */
    async getCurrentSeason(): Promise<Season | undefined> {
        const now = new Date();
        const season = await this.orm.em.findOne(Season, {$or: [
            {"end_date >": now},
            {"end_date": null}
        ]});
        if (season) {
            if (await season.startDate < now)
            {
                return season;
            }
        } else {
            return undefined;
        }
    }

    /**
     * Returns season where (start_date > now and (end_date > now or end_date is null)) or undefined.
     */
    async getUpcomingSeason(): Promise<Season | undefined> {
        const now = new Date();
        const season = await this.orm.em.findOne(Season, {$or: [
            {"end_date >": now},
            {"end_date": null}
        ]});
        if (season) {
            if (await season.startDate > now)
            {
                return season;
            }
        } else {
            return undefined;
        }
    }
        
    async getWeek(date: Date): Promise<number> {
        const season = await this.getCurrentSeason();
        if (!season) throw new Error();

        if (date < season.startDate) return 0;
        
        const elapsedMillis = date.getTime() - season.startDate.getTime();
        const elapsedDays = elapsedMillis / (1000 * 60 * 60 * 24);
        
        return Math.floor(elapsedDays / (season.weekLength));
    }
}
