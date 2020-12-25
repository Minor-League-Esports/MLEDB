import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {Match} from "./Match.type";
import {MatchInput, MatchQuery} from "./Match.inputs";
import {lazyInject} from "../../../services/inversify.config";
import {IMatchService} from "../../../services/Match/MatchService";
import {TYPES} from "../../../services/types";


@Resolver(of => Match)
export class MatchResolver {
    @lazyInject(TYPES.MatchService) matchService: IMatchService;

    // Return all instances of Match
    @Query(() => [Match])
    async allMatches() {
        return this.matchService.getAllMatches(true);
    }

    @Query(() => Match)
    async match(@Arg("id") id: number) {
        return this.matchService.getMatchById(id, true);
    }

    @Query(() => [Match])
    async matches(@Arg("q") q: MatchQuery) {
        return this.matchService.getMatches(q, true);
    }

    @Mutation(() => Match)
    async createMatch(@Arg("data") data: MatchInput) {
        return this.matchService.createMatch(data);
    }

    @Mutation(() => Match)
    async updateMatch(@Arg("data") data: MatchInput, @Arg("id") id: number) {
        return this.matchService.updateMatch(data, id);
    }
}