import {inject, injectable} from "inversify";
import {TeamToCaptain} from "../../models/db/TeamToCaptain/TeamToCaptain.type";
import {TeamToCaptainInput} from "../../models/db/TeamToCaptain/TeamToCaptain.inputs";
import {TYPES} from "../types";
import {EntityData, FilterQuery, MikroORM, Populate} from "@mikro-orm/core";
import {League} from "../../models/db/Enums/League";


export interface ITeamToCaptainService {
    getAllTeamToCaptains(populate?: Populate<TeamToCaptain>): Promise<Array<TeamToCaptain>>;

    getTeamToCaptainById(id: number, populate?: Populate<TeamToCaptain>): Promise<TeamToCaptain | null>;

    getTeamToCaptainByTeamNameAndLeague(teamName: string, league: League, populate?: Populate<TeamToCaptain>): Promise<TeamToCaptain | null>;

    getTeamToCaptains(query: FilterQuery<TeamToCaptain>, populate?: Populate<TeamToCaptain>): Promise<Array<TeamToCaptain>>

    createTeamToCaptain(data: EntityData<TeamToCaptain>): Promise<TeamToCaptain>;

    updateTeamToCaptain(data: TeamToCaptainInput, id: number): Promise<TeamToCaptain>;

    deleteTeamToCaptain(id: number): Promise<TeamToCaptain | null>
}

@injectable()
export class TeamToCaptainService implements ITeamToCaptainService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllTeamToCaptains(populate = false): Promise<Array<TeamToCaptain>> {
        return this.orm.em.find(TeamToCaptain, {}, {populate});
    }

    async getTeamToCaptainById(id: number, populate = false): Promise<TeamToCaptain | null> {
        return this.orm.em.findOneOrFail(TeamToCaptain, {id}, {populate});
    }

    async getTeamToCaptainByTeamNameAndLeague(teamName: string, league: League, populate = false): Promise<TeamToCaptain | null> {
        return this.orm.em.findOne<TeamToCaptain>(TeamToCaptain, <any>{team: teamName, league}, {populate});
    }

    async getTeamToCaptains(query: FilterQuery<TeamToCaptain>, populate = false): Promise<Array<TeamToCaptain>> {
        return this.orm.em.find(TeamToCaptain, <any>query, {populate});
    }

    async createTeamToCaptain(data: EntityData<TeamToCaptain>): Promise<TeamToCaptain> {
        const teamToCaptain = this.orm.em.create(TeamToCaptain, data);
        await this.orm.em.persistAndFlush([teamToCaptain]);
        return teamToCaptain;
    }

    async deleteTeamToCaptain(id: number): Promise<TeamToCaptain | null> {
        const ttc = await this.getTeamToCaptainById(id);
        console.log("||||||||||||||||||||");
        console.log("||||||||||||||||||||");
        console.log("||||||||||||||||||||");
        console.log(ttc);
        if (ttc) {
            await this.orm.em.removeAndFlush(ttc); 
        }
        return ttc;
    }

    async updateTeamToCaptain(data: TeamToCaptainInput, id: number): Promise<TeamToCaptain> {
        let teamToCaptain = await this.orm.em.findOneOrFail(TeamToCaptain, {id});
        teamToCaptain = Object.assign(teamToCaptain, data);
        await this.orm.em.persistAndFlush([teamToCaptain]);
        return teamToCaptain;
    }
}