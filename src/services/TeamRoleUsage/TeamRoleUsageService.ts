import { inject, injectable } from "inversify";
import { TeamRoleUsage } from "../../models/db/TeamRoleUsage/TeamRoleUsage.type";
import { EntityData, FilterQuery, MikroORM, Populate } from "@mikro-orm/core";
import { TYPES } from "../types";

export interface ITeamRoleUsageService {
    getAllTeamRoleUsages(populate?: Populate<TeamRoleUsage>): Promise<Array<TeamRoleUsage>>;

    getTeamRoleUsageById(id: number, populate?: Populate<TeamRoleUsage>): Promise<TeamRoleUsage>;

    getTeamRoleUsages(
        query: FilterQuery<TeamRoleUsage>,
        populate?: Populate<TeamRoleUsage>
    ): Promise<Array<TeamRoleUsage>>;

    createTeamRoleUsage(input: EntityData<TeamRoleUsage>): Promise<TeamRoleUsage>;

    updateTeamRoleUsage(input: EntityData<TeamRoleUsage>, id: number): Promise<TeamRoleUsage>;
}

@injectable()
export class TeamRoleUsageService implements ITeamRoleUsageService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllTeamRoleUsages(populate = false): Promise<Array<TeamRoleUsage>> {
        return this.orm.em.find(TeamRoleUsage, {}, { populate });
    }

    async getTeamRoleUsageById(id: number, populate = false): Promise<TeamRoleUsage> {
        return this.orm.em.findOneOrFail(TeamRoleUsage, { id: id }, { populate });
    }

    async getTeamRoleUsages(query: FilterQuery<TeamRoleUsage>, populate = false): Promise<Array<TeamRoleUsage>> {
        return this.orm.em.find(TeamRoleUsage, <any>query, { populate });
    }

    async createTeamRoleUsage(input: EntityData<TeamRoleUsage>): Promise<TeamRoleUsage> {
        const teamRoleUsage = new TeamRoleUsage(input);
        await this.orm.em.persistAndFlush([teamRoleUsage]);
        return teamRoleUsage;
    }

    async updateTeamRoleUsage(input: EntityData<TeamRoleUsage>, id: number): Promise<TeamRoleUsage> {
        let teamRoleUsage = await this.orm.em.findOneOrFail(TeamRoleUsage, {
            id,
        });
        teamRoleUsage = Object.assign(teamRoleUsage, input);
        await this.orm.em.persistAndFlush([teamRoleUsage]);
        return teamRoleUsage;
    }
}
