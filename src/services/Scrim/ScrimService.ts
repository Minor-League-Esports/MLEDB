import {inject, injectable} from "inversify";
import {Scrim} from "../../models/db/Scrim/Scrim.type";
import {ScrimInput, ScrimQuery} from "../../models/db/Scrim/Scrim.inputs";
import {TYPES} from "../types";
import {MikroORM} from "@mikro-orm/core";


export interface IScrimService {
    getAllScrim(populate?: boolean): Promise<Array<Scrim>>;

    getScrimById(id: number, populate?: boolean): Promise<Scrim>;

    getScrim(query: ScrimQuery, populate?: boolean): Promise<Array<Scrim>>;

    createScrim(data: ScrimInput): Promise<Scrim>;

    updateScrim(data: ScrimInput, id: number): Promise<Scrim>;
}

@injectable()
export class ScrimService implements IScrimService {
    @inject(TYPES.ORM) orm: MikroORM;
    
    async getAllScrim(populate?: boolean): Promise<Array<Scrim>> {
        return this.orm.em.find(Scrim, {}, {populate});
    }

    async getScrimById(id: number, populate?: boolean): Promise<Scrim> {
        return this.orm.em.findOneOrFail(Scrim, {id}, {populate});

    }

    async getScrim(query: ScrimQuery, populate?: boolean): Promise<Array<Scrim>> {
        return this.orm.em.find(Scrim, <any>query, {populate});
    }

    async createScrim(data: ScrimInput): Promise<Scrim> {
        const playerStats = new Scrim(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }

    async updateScrim(data: ScrimInput, id: number): Promise<Scrim> {
        let playerStats = await this.orm.em.findOneOrFail(Scrim, {id});
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
}