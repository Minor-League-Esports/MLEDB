import {Arg, FieldResolver, Mutation, Query, Resolver, Root} from "type-graphql";
import {PlayerStatsCore} from "./PlayerStatsCore.type";
import {PlayerStatsCoreInput, PlayerStatsCoreQuery} from "./PlayerStatsCore.inputs";
import {IPlayerStatsCoreService} from "../../../services/PlayerStats/PlayerStatsCoreService";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";


@Resolver(() => PlayerStatsCore)
export class PlayerStatsCoreResolver {
    @lazyInject(TYPES.PlayerStatsCoreService) playerStatsCoreService: IPlayerStatsCoreService;


    @FieldResolver(() => Number)
    mvpr(@Root() stats: PlayerStatsCore): number {
        return this.playerStatsCoreService.getMVPR(stats);
    }

    // Return all instances of PlayerStatsCore
    // TODO: Maybe nuke this
    @Query(() => [PlayerStatsCore])
    async allPlayerStatsCores(): Promise<Array<PlayerStatsCore>> {
        return this.playerStatsCoreService.getAllPlayerStatsCore(true);
    }

    @Query(() => PlayerStatsCore)
    async playerStatsCore(@Arg("id") id: number): Promise<PlayerStatsCore> {
        return this.playerStatsCoreService.getPlayerStatsCoreById(id);
    }

    @Query(() => [PlayerStatsCore])
    async playerStatsCores(@Arg("q") q: PlayerStatsCoreQuery): Promise<Array<PlayerStatsCore>> {
        return this.playerStatsCoreService.getPlayerStatsCore(q, true);
    }

    @Mutation(() => PlayerStatsCore)
    async createPlayerStatsCore(@Arg("data") data: PlayerStatsCoreInput): Promise<PlayerStatsCore> {
        return this.playerStatsCoreService.createPlayerStatsCore(data);
    }
}