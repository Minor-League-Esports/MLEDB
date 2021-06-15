import { inject, injectable } from "inversify";
import { TYPES } from "../types";
import { EntityData, FilterQuery, MikroORM, Populate } from "@mikro-orm/core";
import { StreamEvent } from "../../models/db/StreamEvent/StreamEvent.type";
import { StreamEventInput } from "../../models/db/StreamEvent/StreamEvent.inputs";

export interface IStreamEventService {
    getAllStreamEvent(populate?: Populate<StreamEvent>): Promise<Array<StreamEvent>>;

    getStreamEventById(id: number, populate?: Populate<StreamEvent>): Promise<StreamEvent>;

    getStreamEvent(query: FilterQuery<StreamEvent>, populate?: Populate<StreamEvent>): Promise<Array<StreamEvent>>;

    createStreamEvent(data: StreamEventInput): Promise<StreamEvent>;

    createStreamEvent(data: EntityData<StreamEvent>): Promise<StreamEvent>;

    updateStreamEvent(data: StreamEventInput, id: number): Promise<StreamEvent>;

    deleteStreamEvent(id: number): Promise<StreamEvent | null>;
}

@injectable()
export class StreamEventService implements IStreamEventService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllStreamEvent(populate = false): Promise<Array<StreamEvent>> {
        return this.orm.em.find(StreamEvent, {}, { populate });
    }

    async getStreamEventById(id: number, populate = false): Promise<StreamEvent> {
        return this.orm.em.findOneOrFail(StreamEvent, { id }, { populate });
    }

    async getStreamEvent(query: FilterQuery<StreamEvent>, populate = false): Promise<Array<StreamEvent>> {
        return this.orm.em.find(StreamEvent, <any>query, { populate });
    }

    async createStreamEvent(data: EntityData<StreamEvent>): Promise<StreamEvent> {
        const streamEvent = await this.orm.em.create(StreamEvent, data);
        await this.orm.em.persistAndFlush([streamEvent]);
        return streamEvent;
    }

    async updateStreamEvent(data: StreamEventInput, id: number): Promise<StreamEvent> {
        let playerStats = await this.orm.em.findOneOrFail(StreamEvent, { id });
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async deleteStreamEvent(id: number): Promise<StreamEvent | null> {
        const streamEvent = await this.getStreamEventById(id);
        if (streamEvent) await this.orm.em.removeAndFlush(streamEvent);
        return streamEvent;
    }
}
