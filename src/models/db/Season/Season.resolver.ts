import { Arg, Mutation, Query, Resolver } from "type-graphql";
import { Season } from "./Season.type";
import { SeasonInput, SeasonQuery } from "./Season.inputs";
import { lazyInject } from "../../../services/inversify.config";
import { ISeasonService } from "../../../services/Season/SeasonService";
import { TYPES } from "../../../services/types";
import { IRosterLockService } from "../../../services/RosterLock/RosterLockService";

@Resolver(() => Season)
export class SeasonResolver {
    @lazyInject(TYPES.SeasonService) seasonService: ISeasonService;
    @lazyInject(TYPES.RosterLockService) rosterLockService: IRosterLockService;

    // Return all instances of Season
    @Query(() => [Season])
    async allSeasons(): Promise<Array<Season>> {
        return this.seasonService.getAllSeason(true);
    }

    @Query(() => Season)
    async season(@Arg("seasonNumber") seasonNumber: number): Promise<Season> {
        return this.seasonService.getSeasonByNumber(seasonNumber, true);
    }

    @Query(() => [Season])
    async seasons(@Arg("q") q: SeasonQuery): Promise<Array<Season>> {
        return this.seasonService.getSeasons(q, true);
    }

    @Query(() => Season, { nullable: true })
    async getCurrentSeason(): Promise<Season | undefined> {
        return this.seasonService.getCurrentSeason();
    }

    @Query(() => Boolean)
    async isCurrentSeasonRosterLocked(): Promise<boolean> {
        return this.rosterLockService.isRosterLocked();
    }

    @Mutation(() => Season)
    async createSeason(@Arg("data") data: SeasonInput): Promise<Season> {
        return this.seasonService.createSeason(data);
    }

    @Mutation(() => Season)
    async updateSeason(@Arg("data") data: SeasonInput, @Arg("seasonNumber") seasonNumber: number): Promise<Season> {
        return this.seasonService.updateSeason(data, seasonNumber);
    }
}
