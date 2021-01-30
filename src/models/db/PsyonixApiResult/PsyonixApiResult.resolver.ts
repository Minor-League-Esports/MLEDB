import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {PsyonixApiResult} from "./PsyonixApiResult.type";
import {PsyonixApiResultInput, PsyonixApiResultQuery} from "./PsyonixApiResult.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {MikroORM} from "@mikro-orm/core";



@Resolver(() => PsyonixApiResult)
export class PsyonixApiResultResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of PsyonixApiResult
    @Query(() => [PsyonixApiResult])
    async allPsyonixApiResults(): Promise<any> {
        return await this.orm.em.find(PsyonixApiResult, {}, {populate:true});
    }

    @Query(() => PsyonixApiResult)
    async psyonixApiResult(@Arg("id") id: number): Promise<any> {
        return await this.orm.em.findOneOrFail(PsyonixApiResult, {id}, {populate: true});
    }

    @Query(()=> [PsyonixApiResult])
    async psyonixApiResults(@Arg("q") q: PsyonixApiResultQuery): Promise<any> {
        return await this.orm.em.find(PsyonixApiResult, Object.assign(q), {populate: true});
    }

    @Mutation(() => PsyonixApiResult)
    async createPsyonixApiResult(@Arg("data") data: PsyonixApiResultInput): Promise<PsyonixApiResult> {
        const psyonixApiResult = new PsyonixApiResult(data);
        await this.orm.em.persistAndFlush([psyonixApiResult]);
        return psyonixApiResult;
    }

    @Mutation(() => PsyonixApiResult)
    async updatePsyonixApiResult(@Arg("data") data: PsyonixApiResultInput, @Arg("id") id: number): Promise<PsyonixApiResult>{
        let psyonixApiResult = await this.orm.em.findOneOrFail(PsyonixApiResult, {id});
        psyonixApiResult = Object.assign(psyonixApiResult, data);
        await this.orm.em.persistAndFlush([psyonixApiResult]);
        return psyonixApiResult;
    }
}