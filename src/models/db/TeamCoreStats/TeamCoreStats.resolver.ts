import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {TeamCoreStats} from "./TeamCoreStats.type";
import {TeamCoreStatsInput, TeamCoreStatsQuery} from "./TeamCoreStats.inputs";
import {lazyInject} from "../../../services/inversify.config";
import {ITeamCoreStatsService} from "../../../services/TeamCoreStats/TeamCoreStatsService";
import {TYPES} from "../../../services/types";


@Resolver(of => TeamCoreStats)
export class TeamCoreStatsResolver {
    @lazyInject(TYPES.TeamCoreStatsService) teamCoreStatsService: ITeamCoreStatsService;

    // Return all instances of TeamCoreStats
    @Query(() => [TeamCoreStats])
    async allTeamCoreStats() {
        return this.teamCoreStatsService.getAllTeamCoreStats(true);
    }

    @Query(() => TeamCoreStats)
    async oneTeamCoreStats(@Arg("id") id: number) {
        return this.teamCoreStatsService.getTeamCoreStatsByNumber(id, true);
    }

    @Query(() => [TeamCoreStats])
    async teamCoreStats(@Arg("q") q: TeamCoreStatsQuery) {
        return this.teamCoreStatsService.getTeamCoreStats(q, true);
    }

    @Mutation(() => TeamCoreStats)
    async createTeamCoreStats(@Arg("data") data: TeamCoreStatsInput) {
        return this.teamCoreStatsService.createTeamCoreStats(data);
    }
}