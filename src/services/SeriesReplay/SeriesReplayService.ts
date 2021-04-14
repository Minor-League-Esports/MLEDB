import {inject, injectable} from "inversify";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {SeriesReplayInput, SeriesReplayQuery} from "../../models/db/SeriesReplay/SeriesReplay.inputs";
import {TYPES} from "../types";
import {EntityData, MikroORM, Populate} from "@mikro-orm/core";


export interface ISeriesReplayService {
    getAllSeriesReplays(populate?: Populate<SeriesReplay>): Promise<Array<SeriesReplay>>;

    getSeriesReplayById(id: number, populate?: Populate<SeriesReplay>): Promise<SeriesReplay>;

    getSeriesReplays(q: SeriesReplayQuery, populate?: Populate<SeriesReplay>): Promise<Array<SeriesReplay>>;

    updateSeriesReplay(data: EntityData<SeriesReplay>, id: number): Promise<SeriesReplay>;

    createSeriesReplay(data: SeriesReplayInput): Promise<SeriesReplay>;
}

@injectable()
export class SeriesReplayService implements ISeriesReplayService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllSeriesReplays(populate = false): Promise<Array<SeriesReplay>> {
        return this.orm.em.find(SeriesReplay, {}, {populate});
    }

    async getSeriesReplayById(id: number, populate = false): Promise<SeriesReplay> {
        return this.orm.em.findOneOrFail(SeriesReplay, {id}, {populate});
    }

    async getSeriesReplays(query: SeriesReplayQuery, populate = false): Promise<Array<SeriesReplay>> {
        return this.orm.em.find(SeriesReplay, <any>query, {populate});
    }

    async updateSeriesReplay(data: EntityData<SeriesReplay>, id: number): Promise<SeriesReplay> {
        let seriesReplay = await this.orm.em.findOneOrFail(SeriesReplay, {id});
        seriesReplay = Object.assign(seriesReplay, data);
        await this.orm.em.persistAndFlush([seriesReplay]);
        return seriesReplay;
    }

    async createSeriesReplay(data: SeriesReplayInput): Promise<SeriesReplay> {
        const playerStats = new SeriesReplay(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
}