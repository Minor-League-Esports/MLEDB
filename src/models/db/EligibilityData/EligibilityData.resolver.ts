import { Arg, Mutation, Query, Resolver } from "type-graphql";
import { EligibilityData } from "./EligibilityData.type";
import { EligibilityDataInput, EligibilityDataQuery } from "./EligibilityData.inputs";
import { TYPES } from "../../../services/types";
import { lazyInject } from "../../../services/inversify.config";
import { MikroORM } from "@mikro-orm/core";

@Resolver(() => EligibilityData)
export class EligibilityDataResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of EligibilityData
    @Query(() => [EligibilityData])
    async allEligibilityData(): Promise<Array<EligibilityData>> {
        return await this.orm.em.find(EligibilityData, {}, { populate: true });
    }

    @Query(() => EligibilityData)
    async eligibilityData(@Arg("id") id: number): Promise<EligibilityData> {
        return await this.orm.em.findOneOrFail(EligibilityData, { id }, { populate: true });
    }

    @Query(() => [EligibilityData])
    async eligibilityDatas(@Arg("q") q: EligibilityDataQuery): Promise<Array<EligibilityData>> {
        return await this.orm.em.find(EligibilityData, Object.assign(q), {
            populate: true,
        });
    }

    @Mutation(() => EligibilityData)
    async createEligibilityData(@Arg("data") data: EligibilityDataInput): Promise<EligibilityData> {
        const eligibilityData = new EligibilityData(data);
        await this.orm.em.persistAndFlush([eligibilityData]);
        return eligibilityData;
    }

    @Mutation(() => EligibilityData)
    async updateEligibilityData(
        @Arg("data") data: EligibilityDataInput,
        @Arg("id") id: number
    ): Promise<EligibilityData> {
        let eligibilityData = await this.orm.em.findOneOrFail(EligibilityData, {
            id,
        });
        eligibilityData = Object.assign(eligibilityData, data);
        await this.orm.em.persistAndFlush([eligibilityData]);
        return eligibilityData;
    }
}
