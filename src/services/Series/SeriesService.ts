import {inject, injectable} from "inversify";
import {Series} from "../../models/db/Series/Series.type";
import {SeriesInput, SeriesQuery} from "../../models/db/Series/Series.inputs";
import {TYPES} from "../types";
import {MikroORM, Populate, wrap} from "@mikro-orm/core";


export interface ISeriesService {
    getAllSeries(populate?: Populate<Series>): Promise<Array<Series>>;

    getSeriesById(id: number, populate?: Populate<Series>): Promise<Series>;

    getSeries(query: SeriesQuery, populate?: Populate<Series>): Promise<Array<Series>>;

    createSeries(data: SeriesInput): Promise<Series>;

    updateSeries(data: SeriesInput, id: number): Promise<Series>;

    getScheduledTime(data: Series): Promise<Date | undefined>;
}

@injectable()
export class SeriesService implements ISeriesService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllSeries(populate = false): Promise<Array<Series>> {
        return this.orm.em.find(Series, {}, {populate});
    }

    async getSeriesById(id: number, populate: Populate<Series> = false): Promise<Series> {
        return this.orm.em.findOneOrFail(Series, {id}, {populate});
    }

    async getSeries(query: SeriesQuery, populate = false): Promise<Array<Series>> {
        return this.orm.em.find(Series, <any>query, {populate});
    }

    async createSeries(data: SeriesInput): Promise<Series> {
        const playerStats = new Series(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async updateSeries(data: SeriesInput, id: number): Promise<Series> {
        let playerStats = await this.orm.em.findOneOrFail(Series, {id});
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async getScheduledTime(series: Series): Promise<Date | undefined> {
        await wrap(series).init();
        if (series.stream_event) {
            await wrap(series.stream_event).init();
            console.log(series.stream_event);
            if (series.stream_event.event_time) return series.stream_event.event_time;
        } else {
            return series.scheduled_time;
        }
    }
}