import { inject, injectable } from "inversify";
import { Division } from "../../models/db/Division/Division.type";
import { MikroORM, Populate } from "@mikro-orm/core";
import { TYPES } from "../types";
import { DivisionInput, DivisionQuery } from "../../models/db/Division/Division.inputs";

export interface IDivisionService {
    getAllDivisions(populate?: Populate<Division>): Promise<Array<Division>>;

    getDivisionByName(divisionName: string, populate?: Populate<Division>): Promise<Division>;

    getDivisions(query: DivisionQuery, populate?: Populate<Division>): Promise<Array<Division>>;

    createDivision(input: DivisionInput): Promise<Division>;

    updateDivision(input: DivisionInput, name: string): Promise<Division>;
}

@injectable()
export class DivisionService implements IDivisionService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllDivisions(populate = false): Promise<Array<Division>> {
        return this.orm.em.find(Division, {}, { populate });
    }

    async getDivisionByName(divisionName: string, populate = false): Promise<Division> {
        return this.orm.em.findOneOrFail(Division, { name: divisionName }, { populate });
    }

    async getDivisions(query: DivisionQuery, populate = false): Promise<Array<Division>> {
        return this.orm.em.find(Division, <any>query, { populate });
    }

    async createDivision(input: DivisionInput): Promise<Division> {
        const division = new Division(input);
        await this.orm.em.persistAndFlush([division]);
        return division;
    }

    async updateDivision(input: DivisionInput, name: string): Promise<Division> {
        let division = await this.orm.em.findOneOrFail(Division, { name });
        division = Object.assign(division, input);
        await this.orm.em.persistAndFlush([division]);
        return division;
    }
}
