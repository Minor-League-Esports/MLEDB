import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {Match} from "./Match.type";
import {MatchInput, MatchQuery} from "./Match.inputs";
import {getORM} from "../../ORMFactory";



@Resolver(of => Match)
export class MatchResolver {

    // Return all instances of Match
    @Query(() => [Match])
    async allMatches() {
        return await (await getORM()).em.find(Match, {}, {populate:true});
    }

    @Query(() => Match)
    async match(@Arg("id") id: number){
        return await (await getORM()).em.findOneOrFail(Match, {id}, {populate:true});
    }

    @Query(()=> [Match])
    async matches(@Arg("q") q: MatchQuery){
        return await (await getORM()).em.find(Match, Object.assign(q), {populate: true})
    }

    @Mutation(() => Match)
    async createMatch(@Arg("data") data: MatchInput) {
        const match = new Match(data);
        await (await getORM()).em.persistAndFlush([match]);
        return match;
    }

    @Mutation(() => Match)
    async updateMatch(@Arg("data") data: MatchInput, @Arg("id") id: number){
        let match = await (await getORM()).em.findOneOrFail(Match, {id});
        match = Object.assign(match, data);
        await (await getORM()).em.persistAndFlush([match]);
        return match;
    }
}