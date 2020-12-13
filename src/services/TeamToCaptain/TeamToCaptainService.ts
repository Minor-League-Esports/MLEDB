import { inject, injectable } from "inversify";
import { TeamToCaptain } from "../../models/db/TeamToCaptain/TeamToCaptain.type";
import { TeamToCaptainInput, TeamToCaptainQuery } from "../../models/db/TeamToCaptain/TeamToCaptain.inputs";
import { TYPES } from "../types";
import { MikroORM } from "@mikro-orm/core";
import { Team } from "discord.js";
import { League } from "../../models/db/Enums/League";


export interface ITeamToCaptainService {
    getAllTeamToCaptains(populate?: boolean): Promise<Array<TeamToCaptain>>;

    getTeamToCaptainById(id: number, populate?: boolean): Promise<TeamToCaptain>;

    getTeamToCaptainByTeamNameAndLeague(teamName: string, league: League, populate?: boolean): Promise<TeamToCaptain>;

    getTeamToCaptains(query: TeamToCaptainQuery, populate?: boolean): Promise<Array<TeamToCaptain>>;

    createTeamToCaptain(data: TeamToCaptainInput): Promise<TeamToCaptain>;

    updateTeamToCaptain(data: TeamToCaptainInput, id: number): Promise<TeamToCaptain>;
}

@injectable()
export class TeamToCaptainService implements ITeamToCaptainService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllTeamToCaptains(populate?: boolean): Promise<Array<TeamToCaptain>> {
        return this.orm.em.find(TeamToCaptain, {}, { populate });
    }

    async getTeamToCaptainById(id: number, populate?: boolean): Promise<TeamToCaptain> {
        return this.orm.em.findOneOrFail(TeamToCaptain, { id }, { populate });
    }

    async getTeamToCaptainByTeamNameAndLeague(teamName: string, league: League, populate?: boolean): Promise<TeamToCaptain> {
        return this.orm.em.findOne(TeamToCaptain, <any>{ team: teamName, league }, { populate });
    }

    async getTeamToCaptains(query: TeamToCaptainQuery, populate?: boolean): Promise<Array<TeamToCaptain>> {
        return this.orm.em.find(TeamToCaptain, <any>query, { populate })
    }

    async createTeamToCaptain(data: TeamToCaptainInput): Promise<TeamToCaptain> {
        const teamToCaptain = new TeamToCaptain(data);
        await this.orm.em.persistAndFlush([teamToCaptain]);
        return teamToCaptain;
    }

    async updateTeamToCaptain(data: TeamToCaptainInput, id: number): Promise<TeamToCaptain> {
        let teamToCaptain = await this.orm.em.findOneOrFail(TeamToCaptain, { id });
        teamToCaptain = Object.assign(teamToCaptain, data);
        await this.orm.em.persistAndFlush([teamToCaptain]);
        return teamToCaptain;
    }
}