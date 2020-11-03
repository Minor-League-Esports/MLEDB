import {Arg, FieldResolver, Mutation, Query, Resolver, Root} from "type-graphql";
import {PlayerStatsCore} from "./PlayerStatsCore.type";
import {PlayerStatsCoreInput, PlayerStatsCoreQuery} from "./PlayerStatsCore.inputs";
import {getORM} from "../../ORMFactory";



@Resolver(of => PlayerStatsCore)
export class PlayerStatsCoreResolver {

    @FieldResolver(()=>Number)
    mvpr(@Root() stats: PlayerStatsCore): Number{
        return stats.goals + (stats.assists * 0.75) + (stats.saves * 0.6) + (stats.shots / 3);
    }

    // Return all instances of PlayerStatsCore
    @Query(() => [PlayerStatsCore])
    async allPlayerStatsCores() {
        return await (await getORM()).em.find(PlayerStatsCore, {}, {populate:true});
    }

    @Query(() => PlayerStatsCore)
    async playerStatsCore(@Arg("id") id: number){
        return await (await getORM()).em.findOneOrFail(PlayerStatsCore, {id}, {populate:true});
    }

    @Query(()=> [PlayerStatsCore])
    async playerStatsCores(@Arg("q") q: PlayerStatsCoreQuery){
        return await (await getORM()).em.find(PlayerStatsCore, Object.assign(q), {populate: true})
    }

    @Mutation(() => PlayerStatsCore)
    async createPlayerStatsCore(@Arg("data") data: PlayerStatsCoreInput) {
        const playerStatsCore = new PlayerStatsCore(data);
        await (await getORM()).em.persistAndFlush([playerStatsCore]);
        return playerStatsCore;
    }
}