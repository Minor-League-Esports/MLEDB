import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {TeamBranding} from "./TeamBranding.type";
import {TeamBrandingInput, TeamBrandingQuery} from "./TeamBranding.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {MikroORM} from "@mikro-orm/core";



@Resolver(() => TeamBranding)
export class TeamBrandingResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of TeamBranding
    @Query(() => [TeamBranding])
    async allTeamBrandings(): Promise<Array<TeamBranding>>{
        return await this.orm.em.find(TeamBranding, {}, {populate:true});
    }

    @Query(() => TeamBranding)
    async teamBranding(@Arg("id") id: number): Promise<TeamBranding>{
        return await this.orm.em.findOneOrFail(TeamBranding, {id}, {populate:true});
    }

    @Query(()=> [TeamBranding])
    async teamBrandings(@Arg("q") q: TeamBrandingQuery): Promise<Array<TeamBranding>>{
        return await this.orm.em.find(TeamBranding, Object.assign(q), {populate: true});
    }

    @Mutation(() => TeamBranding)
    async createTeamBranding(@Arg("data") data: TeamBrandingInput): Promise<TeamBranding> {
        const teamBranding = new TeamBranding(data);
        await this.orm.em.persistAndFlush([teamBranding]);
        return teamBranding;
    }

    @Mutation(() => TeamBranding)
    async updateTeamBranding(@Arg("data") data: TeamBrandingInput, @Arg("id") id: number): Promise<TeamBranding>{
        let teamBranding = await this.orm.em.findOneOrFail(TeamBranding, {id});
        teamBranding = Object.assign(teamBranding, data);
        await this.orm.em.persistAndFlush([teamBranding]);
        return teamBranding;
    }
}