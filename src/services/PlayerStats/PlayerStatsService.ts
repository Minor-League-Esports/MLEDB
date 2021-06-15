import { inject, injectable } from "inversify";
import { PlayerStats } from "../../models/db/PlayerStats/PlayerStats.type";
import { PlayerStatsInput, PlayerStatsQuery } from "../../models/db/PlayerStats/PlayerStats.inputs";
import { TYPES } from "../types";
import { MikroORM, Populate } from "@mikro-orm/core";

export interface IPlayerStatsService {
    getAllPlayerStats(populate?: Populate<PlayerStats>): Promise<Array<PlayerStats>>;

    getPlayerStatsById(id: number, populate?: Populate<PlayerStats>): Promise<PlayerStats>;

    getPlayerStats(query: PlayerStatsQuery, populate?: Populate<PlayerStats>): Promise<Array<PlayerStats>>;

    createPlayerStats(data: PlayerStatsInput): Promise<PlayerStats>;

    updatePlayerStats(data: PlayerStatsInput, id: number): Promise<PlayerStats>;
}

@injectable()
export class PlayerStatsService implements IPlayerStatsService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllPlayerStats(populate = false): Promise<Array<PlayerStats>> {
        return this.orm.em.find(PlayerStats, {}, { populate });
    }

    async getPlayerStatsById(id: number, populate = false): Promise<PlayerStats> {
        return this.orm.em.findOneOrFail(PlayerStats, { id }, { populate });
    }

    async getPlayerStats(query: PlayerStatsQuery, populate = false): Promise<Array<PlayerStats>> {
        return this.orm.em.find(PlayerStats, <any>query, { populate });
    }

    async createPlayerStats(data: PlayerStatsInput): Promise<PlayerStats> {
        const playerStats = new PlayerStats(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async updatePlayerStats(data: PlayerStatsInput, id: number): Promise<PlayerStats> {
        let playerStats = await this.orm.em.findOneOrFail(PlayerStats, { id });
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
}
