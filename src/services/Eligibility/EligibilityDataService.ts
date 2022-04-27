import {FilterQuery, MikroORM, Populate} from "@mikro-orm/core";
import {EntityManager} from "@mikro-orm/postgresql";
import {inject, injectable} from "inversify";
import {ILogService} from "../../Log/LogService";
import {EligibilityDataInput} from "../../models/db/EligibilityData/EligibilityData.inputs";
import {EligibilityData} from "../../models/db/EligibilityData/EligibilityData.type";
import {TYPES} from "../types";
import {lazyInject} from "../inversify.config";

export interface IEligibilityDataService {
    getAllEligibilityData(populate?: Populate<EligibilityData>): Promise<Array<EligibilityData>>;

    getEligibilityDataById(id: number, populate?: Populate<EligibilityData>): Promise<EligibilityData>;

    createEligibilityData(data: EligibilityDataInput): Promise<EligibilityData>;

    updateEligibilityData(data: EligibilityDataInput, id: number): Promise<EligibilityData>;

    getEligibilityDatas(q: FilterQuery<EligibilityData>, populate?: Populate<EligibilityData>): Promise<Array<EligibilityData>>;

    getCutoffDateForPlayer(playerId: number, asOf: Date): Promise<[Date, number] | []>;

    getEligibilityDataByScrimIdAndPlayer(playerId: number, scrimId:number): Promise<boolean>;
}

@injectable()
export class EligibilityDataService implements IEligibilityDataService {
    @inject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.LogService) ls: ILogService;

    async getAllEligibilityData(populate?: Populate<EligibilityData>): Promise<Array<EligibilityData>> {
        return this.orm.em.find(EligibilityData, {}, {populate});
    }

    async getEligibilityDataById(id: number, populate?: Populate<EligibilityData>): Promise<EligibilityData> {
        return this.orm.em.findOneOrFail(EligibilityData, {id}, {populate});
    }

    async createEligibilityData(data: EligibilityDataInput): Promise<EligibilityData> {
        const eligibilityData = new EligibilityData(data);
        try{
            await this.orm.em.persistAndFlush([eligibilityData]);
        } catch (e) {
            await this.ls.reportException(e, `PlayerID:${eligibilityData.player} ScrimID:${eligibilityData.scrim} Failed to map Eligibility Data.`);
        }
        return eligibilityData;

    }

    async updateEligibilityData(data: EligibilityDataInput, id: number): Promise<EligibilityData> {
        let eligibilityData = await this.orm.em.findOneOrFail(EligibilityData, {id});
        eligibilityData = Object.assign(eligibilityData, data);
        await this.orm.em.persistAndFlush([eligibilityData]);
        return eligibilityData;
    }

    async getEligibilityDatas(q: FilterQuery<EligibilityData>, populate?: Populate<EligibilityData>): Promise<Array<EligibilityData>> {
        return this.orm.em.find(EligibilityData, q, {populate});
    }

    async getCutoffDateForPlayer(playerId: number, asOf: Date): Promise<[Date, number] | []> {
        const em: EntityManager = (this.orm.em as EntityManager);
        const result = await em.execute(`
        SELECT created_at + interval '30 days' as "Cutoff Date", sum_points as "Total Points"
        FROM (
                 SELECT eligibility_data.*, SUM(SCRIM_POINTS) OVER (order by created_at desc) as sum_points
                 FROM eligibility_data
                 WHERE eligibility_data.player_id = ${playerId} AND CREATED_AT >= '${asOf.toISOString()}'
                ORDER BY CREATED_AT DESC
             ) ED
        WHERE PLAYER_ID = ${playerId}
            AND SUM_POINTS >= 30
        ORDER BY ED.created_at DESC LIMIT 1;
        `);
        if(result.length) {
            return [result[0]["Cutoff Date"] as Date, result[0]["Total Points"] as number];
        } else {
            return [];
        }
    }

    async getEligibilityDataByScrimIdAndPlayer(playerId:number, scrimId:number): Promise<boolean>{
        const em: EntityManager = (this.orm.em as EntityManager);
        const result = await em.execute(`
        SELECT ID FROM eligibility_data WHERE eligibility_data.player_id = ${playerId} AND eligibility_data.scrim_id = ${scrimId}
        `);
        return !!result.length;
    }
}
