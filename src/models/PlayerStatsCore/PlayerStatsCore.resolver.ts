import {Arg, FieldResolver, Mutation, Query, Resolver, Root} from "type-graphql";
import {PlayerStatsCore} from "./PlayerStatsCore.type";
import {PlayerStatsCoreInput, PlayerStatsCoreQuery} from "./PlayerStatsCore.inputs";
import {getORM} from "../../ORMFactory";
import {IPlayerStatsCoreService} from "../../services/PlayerStats/PlayerStatsCoreService";
import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";


@Resolver(of => PlayerStatsCore)
export class PlayerStatsCoreResolver {
    @lazyInject(TYPES.PlayerStatsCoreService) playerStatsCoreService: IPlayerStatsCoreService;


    @FieldResolver(()=>Number)
    mvpr(@Root() stats: PlayerStatsCore): Number{
        return this.playerStatsCoreService.getMVPR(stats);
    }

    // Return all instances of PlayerStatsCore
    // TODO: Maybe nuke this
    @Query(() => [PlayerStatsCore])
    async allPlayerStatsCores() {
        return this.playerStatsCoreService.getAllPlayerStatsCore(true);
    }

    @Query(() => PlayerStatsCore)
    async playerStatsCore(@Arg("id") id: number){
        return this.playerStatsCoreService.getPlayerStatsCoreById(id);
    }

    @Query(()=> [PlayerStatsCore])
    async playerStatsCores(@Arg("q") q: PlayerStatsCoreQuery){
        return this.playerStatsCoreService.getPlayerStatsCore(q, true);
    }

    @Mutation(() => PlayerStatsCore)
    async createPlayerStatsCore(@Arg("data") data: PlayerStatsCoreInput) {
        return this.playerStatsCoreService.createPlayerStatsCore(data);
    }
}