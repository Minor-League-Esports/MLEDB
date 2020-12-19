import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {PlayerToOrg} from "./PlayerToOrg.type";
import {PlayerToOrgInput, PlayerToOrgQuery} from "./PlayerToOrg.inputs";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {MikroORM} from "@mikro-orm/core";


@Resolver(of => PlayerToOrg)
export class PlayerToOrgResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of PlayerToOrg
    @Query(() => [PlayerToOrg])
    async allPlayerToOrgs() {
        return await this.orm.em.find(PlayerToOrg, {}, {populate: true});
    }

    @Query(() => PlayerToOrg)
    async playerToOrg(@Arg("id") id: number) {
        return await this.orm.em.findOneOrFail(PlayerToOrg, {id}, {populate: true});
    }

    @Query(() => [PlayerToOrg])
    async playerToOrgs(@Arg("q") q: PlayerToOrgQuery) {
        return await this.orm.em.find(PlayerToOrg, Object.assign(q), {populate: true})
    }

    @Mutation(() => PlayerToOrg)
    async createPlayerToOrg(@Arg("data") data: PlayerToOrgInput) {
        const playerToOrg = new PlayerToOrg(data);
        console.log(playerToOrg);
        await this.orm.em.persistAndFlush([playerToOrg]);
        return playerToOrg;
    }

    @Mutation(() => PlayerToOrg)
    async updatePlayerToOrg(@Arg("data") data: PlayerToOrgInput, @Arg("id") id: number) {
        let playerToOrg = await this.orm.em.findOneOrFail(PlayerToOrg, {id});
        playerToOrg = Object.assign(playerToOrg, data);
        await this.orm.em.persistAndFlush([playerToOrg]);
        return playerToOrg;
    }
}