import { Arg, FieldResolver, Mutation, Query, Resolver, Root } from "type-graphql";
import { Team } from "./Team.type";
import { TeamInput, TeamQuery } from "./Team.inputs";
import { League } from "../Enums/League";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { ITeamService } from "../../../services/Team/TeamService";
import { Player } from "../Player/Player.type";

@Resolver(() => Team)
export class TeamResolver {
    @lazyInject(TYPES.TeamService) teamService: ITeamService;

    @FieldResolver(() => Number)
    async averageSalary(@Root() team: Team, @Arg("league", { nullable: true }) league?: League): Promise<number> {
        return this.teamService.getAverageSalaryForTeam(team, league);
    }

    @FieldResolver()
    async totalSalary(@Root() team: Team, @Arg("league", { nullable: true }) league: League): Promise<number> {
        return this.teamService.getTotalSalaryForTeam(team, league);
    }

    @FieldResolver()
    async players(@Root() team: Team, @Arg("league", { nullable: true }) league: League): Promise<Array<Player>> {
        return this.teamService.getPlayers(team, league, false);
    }

    @FieldResolver()
    async captains(@Root() team: Team): Promise<Array<Player>> {
        return this.teamService.getCaptains(team);
    }

    // Return all instances of Team
    @Query(() => [Team])
    async allTeams(): Promise<Array<Team>> {
        return this.teamService.getAllTeams(true);
    }

    @Query(() => Team)
    async team(@Arg("name") name: string): Promise<Team> {
        return this.teamService.getTeamByName(name, true);
    }

    @Query(() => [Team])
    async teams(@Arg("q") q: TeamQuery): Promise<Array<Team>> {
        return this.teamService.getTeams(q as any, true);
    }

    @Mutation(() => Team)
    async createTeam(@Arg("data") data: TeamInput): Promise<Team> {
        return this.teamService.createTeam(data);
    }

    @Mutation(() => Team)
    async updateTeam(@Arg("data") data: TeamInput, @Arg("name") name: string): Promise<Team> {
        return this.teamService.updateTeam(data, name);
    }
}
