import { inject, injectable } from "inversify";
import { PlayerStatsCore } from "../../models/db/PlayerStatsCore/PlayerStatsCore.type";
import { PlayerStatsCoreInput, PlayerStatsCoreQuery } from "../../models/db/PlayerStatsCore/PlayerStatsCore.inputs";
import { TYPES } from "../types";
import { MikroORM, Populate } from "@mikro-orm/core";

export interface IPlayerStatsCoreService {
    getAllPlayerStatsCore(populate?: Populate<PlayerStatsCore>): Promise<Array<PlayerStatsCore>>;

    getPlayerStatsCoreById(id: number, populate?: Populate<PlayerStatsCore>): Promise<PlayerStatsCore>;

    getPlayerStatsCore(
        query: PlayerStatsCoreQuery,
        populate?: Populate<PlayerStatsCore>
    ): Promise<Array<PlayerStatsCore>>;

    createPlayerStatsCore(data: PlayerStatsCoreInput): Promise<PlayerStatsCore>;

    updatePlayerStatsCore(data: PlayerStatsCoreInput, id: number): Promise<PlayerStatsCore>;

    getMVPR(stats: PlayerStatsCore): number;
}

@injectable()
export class PlayerStatsCoreService implements IPlayerStatsCoreService {
    @inject(TYPES.ORM) orm: MikroORM;

    getMVPR(stats: PlayerStatsCore): number {
        return stats.goals + stats.assists * 0.75 + stats.saves * 0.6 + stats.shots / 3;
    }

    async getAllPlayerStatsCore(populate = false): Promise<Array<PlayerStatsCore>> {
        return this.orm.em.find(PlayerStatsCore, {}, { populate });
    }

    async getPlayerStatsCoreById(id: number, populate = false): Promise<PlayerStatsCore> {
        return this.orm.em.findOneOrFail(PlayerStatsCore, { id }, { populate });
    }

    async getPlayerStatsCore(query: PlayerStatsCoreQuery, populate = false): Promise<Array<PlayerStatsCore>> {
        return this.orm.em.find(PlayerStatsCore, <any>query, { populate });
    }

    async createPlayerStatsCore(data: PlayerStatsCoreInput): Promise<PlayerStatsCore> {
        const playerStats = new PlayerStatsCore(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async updatePlayerStatsCore(data: PlayerStatsCoreInput, id: number): Promise<PlayerStatsCore> {
        let playerStats = await this.orm.em.findOneOrFail(PlayerStatsCore, {
            id,
        });
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
}
