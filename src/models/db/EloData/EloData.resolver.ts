import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {EloData} from "./EloData.type";
import {EloDataInput, EloDataQuery} from "./EloData.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {MikroORM} from "@mikro-orm/core";



@Resolver(() => EloData)
export class EloDataResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of EloData
    @Query(() => [EloData])
    async allEloData(): Promise<Array<EloData>> {
        return await this.orm.em.find(EloData, {}, {populate:true});
    }

    @Query(() => EloData)
    async eloNode(@Arg("id") id: number): Promise<EloData> {
        return await this.orm.em.findOneOrFail(EloData, {id}, {populate:true});
    }

    @Query(()=> [EloData])
    async eloNodes(@Arg("q") q: EloDataQuery): Promise<Array<EloData>>{
        return await this.orm.em.find(EloData, Object.assign(q), {populate: true});
    }

    @Mutation(() => EloData)
    async createEloData(@Arg("data") data: EloDataInput): Promise<EloData> {
        const eloData = new EloData(data);
        await this.orm.em.persistAndFlush([eloData]);
        return eloData;
    }

    @Mutation(() => EloData)
    async updateEloData(@Arg("data") data: EloDataInput, @Arg("id") id: number): Promise<EloData>{
        let eloData = await this.orm.em.findOneOrFail(EloData, {id});
        eloData = Object.assign(eloData, data);
        await this.orm.em.persistAndFlush([eloData]);
        return eloData;
    }
}