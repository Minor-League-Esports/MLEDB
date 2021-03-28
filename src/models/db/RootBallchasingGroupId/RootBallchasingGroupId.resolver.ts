import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {RootBallchasingGroupId} from "./RootBallchasingGroupId.type";
import {RootBallchasingGroupIdInput, RootBallchasingGroupIdQuery} from "./RootBallchasingGroupId.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import { MikroORM } from "@mikro-orm/core";



@Resolver(of => RootBallchasingGroupId)
export class RootBallchasingGroupIdResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of RootBallchasingGroupId
    @Query(() => [RootBallchasingGroupId])
    async allRootBallchasingGroupIds() {
        return await this.orm.em.find(RootBallchasingGroupId, {}, {populate:true});
    }

    @Query(() => RootBallchasingGroupId)
    async rootBallchasingGroupId(@Arg("id") id: number){
        return await this.orm.em.findOneOrFail(RootBallchasingGroupId, {id}, {populate:true});
    }

    @Query(()=> [RootBallchasingGroupId])
    async rootBallchasingGroupIds(@Arg("q") q: RootBallchasingGroupIdQuery){
        return await this.orm.em.find(RootBallchasingGroupId, Object.assign(q), {populate: true})
    }

    @Mutation(() => RootBallchasingGroupId)
    async createRootBallchasingGroupId(@Arg("data") data: RootBallchasingGroupIdInput) {
        const rootBallchasingGroupId = new RootBallchasingGroupId(data);
        await this.orm.em.persistAndFlush([rootBallchasingGroupId]);
        return rootBallchasingGroupId;
    }

    @Mutation(() => RootBallchasingGroupId)
    async updateRootBallchasingGroupId(@Arg("data") data: RootBallchasingGroupIdInput, @Arg("id") id: number){
        let rootBallchasingGroupId = await this.orm.em.findOneOrFail(RootBallchasingGroupId, {id});
        rootBallchasingGroupId = Object.assign(rootBallchasingGroupId, data);
        await this.orm.em.persistAndFlush([rootBallchasingGroupId]);
        return rootBallchasingGroupId;
    }
}