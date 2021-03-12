import {MikroORM, Populate} from "@mikro-orm/core";
import {inject, injectable} from "inversify";
import {EligibilityDataInput, EligibilityDataQuery} from "../../models/db/EligibilityData/EligibilityData.inputs";
import {EligibilityData} from "../../models/db/EligibilityData/EligibilityData.type";
import {TYPES} from "../types";

export interface IEligibilityDataService {
    getAllEligibilityData(popultate?: Populate<EligibilityData>): Promise<Array<EligibilityData>>;

    getEligibilityDataById(id: number, populate?: Populate<EligibilityData>): Promise<EligibilityData>;

    createEligibilityData(data: EligibilityDataInput): Promise<EligibilityData>;

    updateEligibilityData(data: EligibilityDataInput, id: number): Promise<EligibilityData>;

    getEligibilityDatas(q: EligibilityDataQuery, populate?: Populate<EligibilityData>): Promise<Array<EligibilityData>>;
}

@injectable()
export class EligibilityDataService implements IEligibilityDataService {
    @inject(TYPES.ORM) orm: MikroORM;

    async getAllEligibilityData(populate?: Populate<EligibilityData>): Promise<Array<EligibilityData>> {
        return this.orm.em.find(EligibilityData, {}, {populate});
    }
    
    async getEligibilityDataById(id: number, populate?: Populate<EligibilityData>): Promise<EligibilityData> {
        return this.orm.em.findOneOrFail(EligibilityData, {id}, {populate});
    }

    async createEligibilityData(data: EligibilityDataInput): Promise<EligibilityData> {
        const eligibilityData = new EligibilityData(data);
        await this.orm.em.persistAndFlush([eligibilityData]);
        return eligibilityData;
    }

    async updateEligibilityData(data: EligibilityDataInput, id: number): Promise<EligibilityData> {
        let eligibilityData = await this.orm.em.findOneOrFail(EligibilityData, {id});
        eligibilityData = Object.assign(eligibilityData, data);
        await this.orm.em.persistAndFlush([eligibilityData]);
        return eligibilityData;
    }

    async getEligibilityDatas(q: EligibilityDataQuery, populate?: Populate<EligibilityData>): Promise<Array<EligibilityData>> {
        return this.orm.em.find(EligibilityData, Object.assign(q), {populate});
    }
}
