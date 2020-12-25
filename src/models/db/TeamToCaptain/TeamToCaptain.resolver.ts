import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {TeamToCaptain} from "./TeamToCaptain.type";
import {TeamToCaptainInput, TeamToCaptainQuery} from "./TeamToCaptain.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {MikroORM} from "@mikro-orm/core";


@Resolver(of => TeamToCaptain)
export class TeamToCaptainResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of TeamToCaptain
    @Query(() => [TeamToCaptain])
    async allTeamToCaptains() {
        return await this.orm.em.find(TeamToCaptain, {}, {populate: true});
    }

    @Query(() => TeamToCaptain)
    async teamToCaptain(@Arg("id") id: number) {
        return await this.orm.em.findOneOrFail(TeamToCaptain, {id}, {populate: true});
    }

    @Query(() => [TeamToCaptain])
    async teamToCaptains(@Arg("q") q: TeamToCaptainQuery) {
        return await this.orm.em.find(TeamToCaptain, Object.assign(q), {populate: true})
    }

    @Mutation(() => TeamToCaptain)
    async createTeamToCaptain(@Arg("data") data: TeamToCaptainInput) {
        const teamToCaptain = new TeamToCaptain(data);
        await this.orm.em.persistAndFlush([teamToCaptain]);
        return teamToCaptain;
    }

    @Mutation(() => TeamToCaptain)
    async updateTeamToCaptain(@Arg("data") data: TeamToCaptainInput, @Arg("id") id: number) {
        let teamToCaptain = await this.orm.em.findOneOrFail(TeamToCaptain, {id});
        teamToCaptain = Object.assign(teamToCaptain, data);
        await this.orm.em.persistAndFlush([teamToCaptain]);
        return teamToCaptain;
    }
}