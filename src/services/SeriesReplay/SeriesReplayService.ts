import {inject, injectable} from "inversify";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {SeriesReplayInput, SeriesReplayQuery} from "../../models/db/SeriesReplay/SeriesReplay.inputs";
import {TYPES} from "../types";
import {MikroORM} from "@mikro-orm/core";


export interface ISeriesReplayService {
    getAllSeriesReplays(populate: boolean): Promise<Array<SeriesReplay>>;

    getSeriesReplayById(id: number, populate: boolean): Promise<SeriesReplay>;

    getSeriesReplays(q: SeriesReplayQuery, populate: boolean): Promise<Array<SeriesReplay>>;

    createSeriesReplay(data: SeriesReplayInput): Promise<SeriesReplay>;
}

@injectable()
export class SeriesReplayService implements ISeriesReplayService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllSeriesReplays(populate?: boolean): Promise<Array<SeriesReplay>> {
        return this.orm.em.find(SeriesReplay, {}, {populate});
    }

    async getSeriesReplayById(id: number, populate?: boolean): Promise<SeriesReplay> {
        return this.orm.em.findOneOrFail(SeriesReplay, {id}, {populate});
    }

    async getSeriesReplays(query: SeriesReplayQuery, populate?: boolean): Promise<Array<SeriesReplay>> {
        return this.orm.em.find(SeriesReplay, <any>query, {populate});
    }

    async createSeriesReplay(data: SeriesReplayInput): Promise<SeriesReplay> {
        const playerStats = new SeriesReplay(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
}