import {inject, injectable} from "inversify";
import {SalaryCap} from "../../models/db/SalaryCap/SalaryCap.type";
import {SalaryCapInput, SalaryCapQuery} from "../../models/db/SalaryCap/SalaryCap.inputs";
import {TYPES} from "../types";
import {MikroORM, Populate} from "@mikro-orm/core";
import {League} from "../../models/db/Enums/League";


export interface ISalaryCapService {
    getAllSalaryCaps(populate?: Populate<SalaryCap>): Promise<Array<SalaryCap>>;

    getSalaryCapById(id: number, populate?: Populate<SalaryCap>): Promise<SalaryCap>;

    getSalaryCaps(query: SalaryCapQuery, populate?: Populate<SalaryCap>): Promise<Array<SalaryCap>>;

    createSalaryCap(data: SalaryCapInput): Promise<SalaryCap>;

    updateSalaryCap(data: SalaryCapInput, id: number): Promise<SalaryCap>;

    getSalaryCapByLeague(league:League): Promise<number>;
}

@injectable()
export class SalaryCapService implements ISalaryCapService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllSalaryCaps(populate = false): Promise<Array<SalaryCap>> {
        return this.orm.em.find(SalaryCap, {}, {populate});
    }

    async getSalaryCapById(id: number, populate = false): Promise<SalaryCap> {
        return this.orm.em.findOneOrFail(SalaryCap, {id}, {populate});

    }

    async getSalaryCaps(query: SalaryCapQuery, populate = false): Promise<Array<SalaryCap>> {
        return this.orm.em.find(SalaryCap, <any>query, {populate});
    }

    async createSalaryCap(data: SalaryCapInput): Promise<SalaryCap> {
        const salaryCap = new SalaryCap(data);
        await this.orm.em.persistAndFlush([salaryCap]);
        return salaryCap;
    }

    async updateSalaryCap(data: SalaryCapInput, id: number): Promise<SalaryCap> {
        let salaryCap = await this.orm.em.findOneOrFail(SalaryCap, {id});
        salaryCap = Object.assign(salaryCap, data);
        await this.orm.em.persistAndFlush([salaryCap]);
        return salaryCap;
    }

    async getSalaryCapByLeague(league:League): Promise<number>{
        return (await this.orm.em.findOneOrFail(SalaryCap, {league})).maxSalary;
    }
}