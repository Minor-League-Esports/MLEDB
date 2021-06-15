import { Arg, Mutation, Query, Resolver } from "type-graphql";
import { PlayerStats } from "./PlayerStats.type";
import { PlayerStatsInput, PlayerStatsQuery } from "./PlayerStats.inputs";
import { IPlayerStatsService } from "../../../services/PlayerStats/PlayerStatsService";
import { TYPES } from "../../../services/types";
import { lazyInject } from "../../../services/inversify.config";

@Resolver(() => PlayerStats)
export class PlayerStatsResolver {
    @lazyInject(TYPES.PlayerStatsService)
    playerStatsService: IPlayerStatsService;

    // Return all instances of PlayerStats
    @Query(() => [PlayerStats])
    async allPlayerStats(): Promise<Array<PlayerStats>> {
        return this.playerStatsService.getAllPlayerStats(true);
    }

    @Query(() => PlayerStats)
    async onePlayerStat(@Arg("id") id: number): Promise<PlayerStats> {
        return this.playerStatsService.getPlayerStatsById(id, true);
    }

    @Query(() => [PlayerStats])
    async playerStats(@Arg("q") q: PlayerStatsQuery): Promise<Array<PlayerStats>> {
        return this.playerStatsService.getPlayerStats(q, true);
    }

    @Mutation(() => PlayerStats)
    async createPlayerStats(@Arg("data") data: PlayerStatsInput): Promise<PlayerStats> {
        return this.playerStatsService.createPlayerStats(data);
    }

    @Mutation(() => PlayerStats)
    async updatePlayerStats(@Arg("data") data: PlayerStatsInput, @Arg("id") id: number): Promise<PlayerStats> {
        return this.playerStatsService.updatePlayerStats(data, id);
    }
}
