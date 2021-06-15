import { EntityData, FilterQuery, MikroORM, Populate } from "@mikro-orm/core";
import { inject, injectable } from "inversify";
import { LeagueBranding } from "../../models/db/LeagueBranding/LeagueBranding.type";
import { TYPES } from "../types";

export interface ILeagueBrandingService {
    getAllLeagueBranding(populate?: Populate<LeagueBranding>): Promise<Array<LeagueBranding>>;

    getLeagueBrandingById(id: number, populate?: Populate<LeagueBranding>): Promise<LeagueBranding>;

    getLeagueBranding(
        query: FilterQuery<LeagueBranding>,
        populate?: Populate<LeagueBranding>
    ): Promise<Array<LeagueBranding>>;

    createLeagueBranding(data: EntityData<LeagueBranding>): Promise<LeagueBranding>;

    updateLeagueBranding(data: EntityData<LeagueBranding>, id: number): Promise<LeagueBranding>;
}

@injectable()
export class LeagueBrandingService implements ILeagueBrandingService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllLeagueBranding(populate = false): Promise<Array<LeagueBranding>> {
        return this.orm.em.find(LeagueBranding, {}, { populate });
    }

    async getLeagueBrandingById(id: number, populate = false): Promise<LeagueBranding> {
        return this.orm.em.findOneOrFail(LeagueBranding, { id }, { populate });
    }

    async getLeagueBranding(query: FilterQuery<LeagueBranding>, populate = false): Promise<Array<LeagueBranding>> {
        return this.orm.em.find(LeagueBranding, <any>query, { populate });
    }

    async createLeagueBranding(data: EntityData<LeagueBranding>): Promise<LeagueBranding> {
        const playerStats = new LeagueBranding(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async updateLeagueBranding(data: EntityData<LeagueBranding>, id: number): Promise<LeagueBranding> {
        let playerStats = await this.orm.em.findOneOrFail(LeagueBranding, {
            id,
        });
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
}
