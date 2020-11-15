import {MikroORM} from "@mikro-orm/core";
import {Team} from "../../models/Team/Team.type";
import {IPlayerService} from "../Player/PlayerService";
import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {League} from "../../models/Enums/League";
import {Player} from "../../models/Player/Player.type";

export interface ITeamService {
    getTeamByMLEID(mleid: number): Promise<Team>;

    getTeamByDiscordId(discordId: string): Promise<Team>;

    getTeamByName(teamName: string): Promise<Team>;

    getAverageSalaryForTeam(team: Team, league?: League): Promise<number>;

    getTotalSalaryForTeam(team: Team, league?: League): Promise<number>;

    getPlayers(team: Team, league?: League): Promise<Array<Player>>;
}

@injectable()
export class TeamService implements ITeamService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    async getTeamByMLEID(mleid: number): Promise<Team> {
        const player = await this.playerService.getPlayerByMLEID(mleid);
        return player.team;
    }

    async getTeamByDiscordId(discordId: string): Promise<Team> {
        const player = await this.playerService.getPlayerByDiscordId(discordId);
        return player.team;
    }

    async getTeamByName(teamName: string): Promise<Team> {
        teamName = teamName.charAt(0).toUpperCase() + teamName.slice(1).toLowerCase();
        return this.orm.em.findOneOrFail(Team, {name: teamName});
    }

    async getAverageSalaryForTeam(team: Team, league?: League): Promise<number> {
        await team.players.init();
        let output = 0;
        if (league) {
            let leaguePlayers = team.players.getItems().filter(p => p.league.toLowerCase() === league.toLowerCase());
            if (leaguePlayers.length === 0) output = 0;
            else output = leaguePlayers.reduce((v, p) => v + p.salary, 0) / leaguePlayers.length;
        } else {
            output = team.players.getItems().reduce((v, p) => v + p.salary, 0) / team.players.count();
        }
        return Math.round(output * 100) / 100;
    }

    async getTotalSalaryForTeam(team: Team, league?: League): Promise<number> {
        if (league) {
            let leaguePlayers = team.players.getItems().filter(p => p.league.toLowerCase() === league.toLowerCase())
            if (leaguePlayers.length === 0) return 0;
            return leaguePlayers.reduce((v, p) => v + p.salary, 0);
        } else {
            return team.players.getItems().reduce((v, p) => v + p.salary, 0);
        }
    }

    async getPlayers(team: Team, league?: League): Promise<Array<Player>> {
        if (league) {
            return team.players.getItems().filter(p => p.league.toLowerCase() === league.toLowerCase());
        } else {
            return team.players.getItems();
        }
    }
}
