import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {LeagueBranding} from "./LeagueBranding.type";
import {LeagueBrandingInput, LeagueBrandingQuery} from "./LeagueBranding.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {MikroORM} from "@mikro-orm/core";



@Resolver(() => LeagueBranding)
export class LeagueBrandingResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of LeagueBranding
    @Query(() => [LeagueBranding])
    async allLeagueBrandings(): Promise<Array<LeagueBranding>> {
        return await this.orm.em.find(LeagueBranding, {}, {populate:true});
    }

    @Query(() => LeagueBranding)
    async leagueBranding(@Arg("id") id: number): Promise<LeagueBranding>{
        return await this.orm.em.findOneOrFail(LeagueBranding, {id}, {populate:true});
    }

    @Query(()=> [LeagueBranding])
    async leagueBrandings(@Arg("q") q: LeagueBrandingQuery): Promise<Array<LeagueBranding>>{
        return await this.orm.em.find(LeagueBranding, Object.assign(q), {populate: true});
    }

    @Mutation(() => LeagueBranding)
    async createLeagueBranding(@Arg("data") data: LeagueBrandingInput): Promise<LeagueBranding> {
        const leagueBranding = new LeagueBranding(data);
        await this.orm.em.persistAndFlush([leagueBranding]);
        return leagueBranding;
    }

    @Mutation(() => LeagueBranding)
    async updateLeagueBranding(@Arg("data") data: LeagueBrandingInput, @Arg("id") id: number): Promise<LeagueBranding>{
        let leagueBranding = await this.orm.em.findOneOrFail(LeagueBranding, {id});
        leagueBranding = Object.assign(leagueBranding, data);
        await this.orm.em.persistAndFlush([leagueBranding]);
        return leagueBranding;
    }
}