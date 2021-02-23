import {Arg, Authorized, Query, Resolver} from "type-graphql";
import {PsyonixApiResult} from "./PsyonixApiResult.type";
import {PsyonixApiResultQuery} from "./PsyonixApiResult.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {MikroORM} from "@mikro-orm/core";
import { AuthenticationTier } from "../Enums/AuthenticationTier";



@Resolver(() => PsyonixApiResult)
export class PsyonixApiResultResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of PsyonixApiResult
    @Query(() => [PsyonixApiResult])
    @Authorized(AuthenticationTier.ADMIN)
    async allPsyonixApiResults(): Promise<any> {
        return await this.orm.em.find(PsyonixApiResult, {}, {populate:true});
    }

    @Query(() => PsyonixApiResult)
    @Authorized(AuthenticationTier.ADMIN)
    async psyonixApiResult(@Arg("id") id: number): Promise<any> {
        return await this.orm.em.findOneOrFail(PsyonixApiResult, {id}, {populate: true});
    }

    @Query(()=> [PsyonixApiResult])
    @Authorized(AuthenticationTier.ADMIN)
    async psyonixApiResults(@Arg("q") q: PsyonixApiResultQuery): Promise<any> {
        return await this.orm.em.find(PsyonixApiResult, Object.assign(q), {populate: true});
    }
}