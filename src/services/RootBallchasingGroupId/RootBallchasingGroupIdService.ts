import { EntityData, FilterQuery, MikroORM, Populate } from "@mikro-orm/core";
import {inject, injectable} from "inversify";
import { RootBallchasingGroupIdInput } from "../../models/db/RootBallchasingGroupId/RootBallchasingGroupId.inputs";
import { RootBallchasingGroupId } from "../../models/db/RootBallchasingGroupId/RootBallchasingGroupId.type";
import {TYPES} from "../types";

export interface IRootBallchasingGroupIdService {
    getAllRootBallchasingGroupId(populate?: Populate<RootBallchasingGroupId>): Promise<Array<RootBallchasingGroupId>>;

    getRootBallchasingGroupIdById(id: number, populate?: Populate<RootBallchasingGroupId>): Promise<RootBallchasingGroupId>;

    getRootBallchasingGroupId(query: FilterQuery<RootBallchasingGroupId>, populate?: Populate<RootBallchasingGroupId>): Promise<Array<RootBallchasingGroupId>>;

    createRootBallchasingGroupId(data: RootBallchasingGroupIdInput): Promise<RootBallchasingGroupId>;

    createRootBallchasingGroupId(data: EntityData<RootBallchasingGroupId>): Promise<RootBallchasingGroupId>;

    updateRootBallchasingGroupId(data: RootBallchasingGroupIdInput, id: number): Promise<RootBallchasingGroupId>;

    deleteRootBallchasingGroupId(id: number): Promise<RootBallchasingGroupId | null>;
}

@injectable()
export class RootBallchasingGroupIdService implements IRootBallchasingGroupIdService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllRootBallchasingGroupId(populate = false): Promise<Array<RootBallchasingGroupId>> {
        return this.orm.em.find(RootBallchasingGroupId, {}, {populate});
    }

    async getRootBallchasingGroupIdById(id: number, populate = false): Promise<RootBallchasingGroupId> {
        return this.orm.em.findOneOrFail(RootBallchasingGroupId, {id}, {populate});
    }

    async getRootBallchasingGroupId(query: FilterQuery<RootBallchasingGroupId>, populate = false): Promise<Array<RootBallchasingGroupId>> {
        return this.orm.em.find(RootBallchasingGroupId, <any>query, {populate});
    }

    async createRootBallchasingGroupId(data: EntityData<RootBallchasingGroupId>): Promise<RootBallchasingGroupId> {
        const rootBallchasingGroupId = await this.orm.em.create(RootBallchasingGroupId, data);
        await this.orm.em.persistAndFlush([RootBallchasingGroupId]);
        return rootBallchasingGroupId;
    }

    async updateRootBallchasingGroupId(data: RootBallchasingGroupIdInput, id: number): Promise<RootBallchasingGroupId> {
        let playerStats = await this.orm.em.findOneOrFail(RootBallchasingGroupId, {id});
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async deleteRootBallchasingGroupId(id: number): Promise<RootBallchasingGroupId | null> {
        const rootBallchasingGroupId = await this.getRootBallchasingGroupIdById(id);
        if (RootBallchasingGroupId) await this.orm.em.removeAndFlush(rootBallchasingGroupId);
        return rootBallchasingGroupId;
    }
}