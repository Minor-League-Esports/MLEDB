import {MikroORM, Populate} from "@mikro-orm/core";
import {inject, injectable} from "inversify";
import {EligibilityDataQuery} from "../../models/db/EligibilityData/EligibilityData.inputs";
import {EligibilityData} from "../../models/db/EligibilityData/EligibilityData.type";
import {TYPES} from "../types";

export interface IEligibilityDataService {
    getEligibilityDataById(id: number, populate?: Populate<EligibilityData>): Promise<EligibilityData>;

    getEligibilityDatas(q: EligibilityDataQuery, populate?: Populate<EligibilityData>): Promise<Array<EligibilityData>>;
}

@injectable()
export class EligibilityDataService {
    @inject(TYPES.ORM) orm: MikroORM;
    
    getEligibilityDataById(id: number, populate?: Populate<EligibilityData>): Promise<EligibilityData> {
        return this.orm.em.findOneOrFail(EligibilityData, {id}, {populate});
    }

    getEligibilityDatas(q: EligibilityDataQuery, populate?: Populate<EligibilityData>): Promise<Array<EligibilityData>> {
        return this.orm.em.find(EligibilityData, Object.assign(q), {populate});
    }
}
