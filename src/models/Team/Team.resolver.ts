import {Arg, FieldResolver, Mutation, Query, Resolver, Root} from "type-graphql";
import {Team} from "./Team.type";
import {TeamInput, TeamQuery} from "./Team.inputs";
import {orm} from "../../index";
import {Player} from "../Player/Player.type";
import {League} from "../Enums/League";



@Resolver(of => Team)
export class TeamResolver {

    @FieldResolver()
    async averageSalary(@Root() team: Team, @Arg("league", {nullable:true}) league: League){
        if(league) {
            let leaguePlayers = team.players.getItems().filter(p => p.league.toLowerCase() === league.toLowerCase())
            if(leaguePlayers.length === 0) return 0;
            return leaguePlayers.reduce((v, p) => v + p.salary, 0) / leaguePlayers.length;
        } else {
            return team.players.getItems().reduce((v, p) => v + p.salary, 0) / team.players.count()
        }
    }

    @FieldResolver()
    async totalSalary(@Root() team: Team, @Arg("league", {nullable:true}) league: League){
        if(league) {
            let leaguePlayers = team.players.getItems().filter(p => p.league.toLowerCase() === league.toLowerCase())
            if(leaguePlayers.length === 0) return 0;
            return leaguePlayers.reduce((v, p) => v + p.salary, 0);
        } else {
            return team.players.getItems().reduce((v, p) => v + p.salary, 0);
        }
    }

    @FieldResolver()
    async players(@Root() team: Team, @Arg("league", {nullable: true}) league: League){
        if(league){
            return team.players.getItems().filter(p => p.league.toLowerCase() === league.toLowerCase());
        } else {
            return team.players;
        }
    }

    // Return all instances of Team
    @Query(() => [Team])
    async allTeams() {
        return await orm.em.find(Team, {}, {populate:true});
    }

    @Query(() => Team)
    async team(@Arg("name") name: string){
        return await orm.em.findOneOrFail(Team, {name}, {populate:true});
    }

    @Query(()=>[Team])
    async teams(@Arg("q") q: TeamQuery){
        return await orm.em.find(Team, Object.assign(q), {populate:true});
    }


    @Mutation(() => Team)
    async createTeam(@Arg("data") data: TeamInput) {
        const team = new Team(data);
        await orm.em.persistAndFlush([team]);
        return team;
    }

    @Mutation(() => Team)
    async updateTeam(@Arg("data") data: TeamInput, @Arg("name") name: string){
        let team = await orm.em.findOneOrFail(Team, {name});
        team = Object.assign(team, data);
        await orm.em.persistAndFlush([team]);
        return team;
    }
}