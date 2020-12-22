import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {Season} from "./Season.type";
import {SeasonInput, SeasonQuery} from "./Season.inputs";
import {lazyInject} from "../../../services/inversify.config";
import {ISeasonService} from "../../../services/Season/SeasonService";
import {TYPES} from "../../../services/types";


@Resolver(of => Season)
export class SeasonResolver {
    @lazyInject(TYPES.SeasonService) seasonService: ISeasonService;

    // Return all instances of Season
    @Query(() => [Season])
    async allSeasons() {
        return this.seasonService.getAllSeason(true);
    }

    @Query(() => Season)
    async season(@Arg("seasonNumber") seasonNumber: number) {
        return this.seasonService.getSeasonByNumber(seasonNumber, true);
    }

    @Query(() => [Season])
    async seasons(@Arg("q") q: SeasonQuery) {
        return this.seasonService.getSeasons(q, true);
    }

    @Mutation(() => Season)
    async createSeason(@Arg("data") data: SeasonInput) {
        return this.seasonService.createSeason(data);
    }

    @Mutation(() => Season)
    async updateSeason(@Arg("data") data: SeasonInput, @Arg("seasonNumber") seasonNumber: number) {
        return this.seasonService.updateSeason(data, seasonNumber);
    }
}