import {inject, injectable} from "inversify";
import {Scrim} from "../../models/db/Scrim/Scrim.type";
import {ScrimInput, ScrimQuery} from "../../models/db/Scrim/Scrim.inputs";
import {TYPES} from "../types";
import {MikroORM, Populate} from "@mikro-orm/core";


export interface IScrimService {
    getAllScrim(populate?: Populate<Scrim>): Promise<Array<Scrim>>;

    getScrimById(id: number, populate?: Populate<Scrim>): Promise<Scrim>;

    getScrim(query: ScrimQuery, populate?: Populate<Scrim>): Promise<Array<Scrim>>;

    createScrim(data: ScrimInput): Promise<Scrim>;

    updateScrim(data: ScrimInput, id: number): Promise<Scrim>;
}

@injectable()
export class ScrimService implements IScrimService {
    @inject(TYPES.ORM) orm: MikroORM;
    
    async getAllScrim(populate = false): Promise<Array<Scrim>> {
        return this.orm.em.find(Scrim, {}, {populate});
    }

    async getScrimById(id: number, populate = false): Promise<Scrim> {
        return this.orm.em.findOneOrFail(Scrim, {id}, {populate});

    }

    async getScrim(query: ScrimQuery, populate = false): Promise<Array<Scrim>> {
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