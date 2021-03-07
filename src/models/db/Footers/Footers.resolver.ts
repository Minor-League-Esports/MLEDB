import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {Footers} from "./Footers.type";
import {FootersInput, FootersQuery} from "./Footers.inputs";
import {TYPES} from "../../../services/types";
import {lazyInject} from "../../../services/inversify.config";
import {MikroORM} from "@mikro-orm/core";



@Resolver(() => Footers)
export class FootersResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    // Return all instances of Footers
    @Query(() => [Footers])
    async allFooters(): Promise<Array<Footers>> {
        return await this.orm.em.find(Footers, {}, {populate:true});
    }

    @Query(() => Footers)
    async footer(@Arg("id") id: number): Promise<Footers>{
        return await this.orm.em.findOneOrFail(Footers, {id}, {populate:true});
    }

    @Query(()=> [Footers])
    async footers(@Arg("q") q: FootersQuery): Promise<Array<Footers>> {
        return await this.orm.em.find(Footers, Object.assign(q), {populate: true});
    }

    @Mutation(() => Footers)
    async createFooters(@Arg("data") data: FootersInput): Promise<Footers> {
        const footers = new Footers(data);
        await this.orm.em.persistAndFlush([footers]);
        return footers;
    }

    @Mutation(() => Footers)
    async updateFooters(@Arg("data") data: FootersInput, @Arg("id") id: number): Promise<Footers>{
        let footers = await this.orm.em.findOneOrFail(Footers, {id});
        footers = Object.assign(footers, data);
        await this.orm.em.persistAndFlush([footers]);
        return footers;
    }
}