import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {PlayerStats} from "./PlayerStats.type";
import {PlayerStatsInput, PlayerStatsQuery} from "./PlayerStats.inputs";
import {getORM} from "../../ORMFactory";



@Resolver(of => PlayerStats)
export class PlayerStatsResolver {

    // Return all instances of PlayerStats
    @Query(() => [PlayerStats])
    async allPlayerStats() {
        return await (await getORM()).em.find(PlayerStats, {}, {populate:true});
    }

    @Query(() => PlayerStats)
    async onePlayerStat(@Arg("id") id: number){
        return await (await getORM()).em.findOneOrFail(PlayerStats, {id}, {populate:true});
    }

    @Query(()=> [PlayerStats])
    async playerStats(@Arg("q") q: PlayerStatsQuery){
        return await (await getORM()).em.find(PlayerStats, Object.assign(q), {populate: true})
    }

    @Mutation(() => PlayerStats)
    async createPlayerStats(@Arg("data") data: PlayerStatsInput) {
        const playerStats = new PlayerStats(data);
        await (await getORM()).em.persistAndFlush([playerStats]);
        return playerStats;
    }

    @Mutation(() => PlayerStats)
    async updatePlayerStats(@Arg("data") data: PlayerStatsInput, @Arg("id") id: number){
        let playerStats = await (await getORM()).em.findOneOrFail(PlayerStats, {id});
        playerStats = Object.assign(playerStats, data);
        await (await getORM()).em.persistAndFlush([playerStats]);
        return playerStats;
    }
}