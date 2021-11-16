import {inject, injectable} from "inversify";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {TYPES} from "../types";
import {EntityData, FilterQuery, MikroORM, Populate} from "@mikro-orm/core";
import { Team } from "../../models/db/Team/Team.type";


export interface ISeriesReplayService {
    getAllSeriesReplays(populate?: Populate<SeriesReplay>): Promise<Array<SeriesReplay>>;

    getSeriesReplayById(id: number, populate?: Populate<SeriesReplay>): Promise<SeriesReplay>;

    getSeriesReplays(q: FilterQuery<SeriesReplay>, populate?: Populate<SeriesReplay>): Promise<Array<SeriesReplay>>;

    updateSeriesReplay(data: EntityData<SeriesReplay>, id: number): Promise<SeriesReplay>;

    createSeriesReplay(data: EntityData<SeriesReplay>): Promise<SeriesReplay>;

    deleteSeriesReplay(id: number): Promise<SeriesReplay | null>;

    createDummySeriesReplay(seriesId: number, winningTeam?: Team): Promise<SeriesReplay>;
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

    async getSeriesReplays(query: FilterQuery<SeriesReplay>, populate = false): Promise<Array<SeriesReplay>> {
        return this.orm.em.find(SeriesReplay, <any>query, {populate});
    }

    async updateSeriesReplay(data: EntityData<SeriesReplay>, id: number): Promise<SeriesReplay> {
        await this.orm.em.nativeUpdate(SeriesReplay, {id}, {...data, updated_at: new Date()});
        return await this.orm.em.findOneOrFail(SeriesReplay, {id});
    }

    async createSeriesReplay(data: EntityData<SeriesReplay>): Promise<SeriesReplay> {
        const seriesReplay = new SeriesReplay(data);
        await this.orm.em.persistAndFlush([seriesReplay]);
        return seriesReplay;
    }

    async deleteSeriesReplay(id: number): Promise<SeriesReplay | null> {
        const seriesReplay = await this.getSeriesReplayById(id);
        if (seriesReplay) await this.orm.em.removeAndFlush(seriesReplay);
        return seriesReplay;
    }

    async createDummySeriesReplay(seriesId: number, winningTeam?: Team): Promise<SeriesReplay> {
        const toCreate = new SeriesReplay({
            winningTeam: winningTeam,
            duration: -1,
            overtime: false,
            series: seriesId,
            isDummy: true
        });
        const seriesReplay = await this.createSeriesReplay(toCreate);
        return seriesReplay;
    }
}