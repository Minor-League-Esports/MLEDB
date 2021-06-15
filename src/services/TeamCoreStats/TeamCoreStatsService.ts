import { inject, injectable } from "inversify";
import { TeamCoreStats } from "../../models/db/TeamCoreStats/TeamCoreStats.type";
import { TeamCoreStatsInput, TeamCoreStatsQuery } from "../../models/db/TeamCoreStats/TeamCoreStats.inputs";
import { TYPES } from "../types";
import { MikroORM, Populate } from "@mikro-orm/core";

export interface ITeamCoreStatsService {
    getAllTeamCoreStats(populate?: Populate<TeamCoreStats>): Promise<Array<TeamCoreStats>>;

    getTeamCoreStatsByNumber(id: number, populate?: Populate<TeamCoreStats>): Promise<TeamCoreStats>;

    getTeamCoreStats(query: TeamCoreStatsQuery, populate?: Populate<TeamCoreStats>): Promise<Array<TeamCoreStats>>;

    createTeamCoreStats(data: TeamCoreStatsInput): Promise<TeamCoreStats>;

    updateTeamCoreStats(data: TeamCoreStatsInput, id: number): Promise<TeamCoreStats>;
}

@injectable()
export class TeamCoreStatsService implements ITeamCoreStatsService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllTeamCoreStats(populate = false): Promise<Array<TeamCoreStats>> {
        return this.orm.em.find(TeamCoreStats, {}, { populate });
    }

    async getTeamCoreStatsByNumber(id: number, populate = false): Promise<TeamCoreStats> {
        return this.orm.em.findOneOrFail(TeamCoreStats, { id }, { populate });
    }

    async getTeamCoreStats(query: TeamCoreStatsQuery, populate = false): Promise<Array<TeamCoreStats>> {
        return this.orm.em.find(TeamCoreStats, <any>query, { populate });
    }

    async createTeamCoreStats(data: TeamCoreStatsInput): Promise<TeamCoreStats> {
        const playerStats = new TeamCoreStats(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async updateTeamCoreStats(data: TeamCoreStatsInput, id: number): Promise<TeamCoreStats> {
        let playerStats = await this.orm.em.findOneOrFail(TeamCoreStats, {
            id,
        });
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
}
