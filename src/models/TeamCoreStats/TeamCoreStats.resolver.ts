import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {TeamCoreStats} from "./TeamCoreStats.type";
import {TeamCoreStatsInput, TeamCoreStatsQuery} from "./TeamCoreStats.inputs";
import {getORM} from "../../ORMFactory";



@Resolver(of => TeamCoreStats)
export class TeamCoreStatsResolver {

    // Return all instances of TeamCoreStats
    @Query(() => [TeamCoreStats])
    async allTeamCoreStats() {
        return await (await getORM()).em.find(TeamCoreStats, {}, {populate:true});
    }

    @Query(() => TeamCoreStats)
    async oneTeamCoreStats(@Arg("id") id: number){
        return await (await getORM()).em.findOneOrFail(TeamCoreStats, {id}, {populate:true});
    }

    @Query(()=> [TeamCoreStats])
    async teamCoreStats(@Arg("q") q: TeamCoreStatsQuery){
        return await (await getORM()).em.find(TeamCoreStats, Object.assign(q), {populate: true})
    }

    @Mutation(() => TeamCoreStats)
    async createTeamCoreStats(@Arg("data") data: TeamCoreStatsInput) {
        const teamCoreStats = new TeamCoreStats(data);
        await (await getORM()).em.persistAndFlush([teamCoreStats]);
        return teamCoreStats;
    }
}