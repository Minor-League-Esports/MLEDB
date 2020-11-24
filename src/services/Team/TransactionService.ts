import {inject, injectable} from "inversify";
import {Team} from "../../models/Team/Team.type";
import {Player} from "../../models/Player/Player.type";
import {Role} from "../../models/Enums/Role";
import {TYPES} from "../types";
import {IPlayerService} from "../Player/PlayerService";
import {ITeamService} from "./TeamService";
import {PlayerInput} from "../../models/Player/Player.inputs";


export interface ITransactionService {
    signPlayerToTeam(player: Player, team: Team, role: Role): Promise<Team>;

    dropPlayerFromTeam(player: Player): Promise<Team>;

}

@injectable()
export class TransactionService implements ITransactionService {
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.TeamService) teamService: ITeamService;

    async dropPlayerFromTeam(player: Player): Promise<Team> {
        if (player.team.name === "FA"){
            throw new Error("Player must be rostered on your team")
        }
        const special_teams = [
            "FA",
            "RFA",
            "Waivers"
        ];
        if (special_teams.includes(player.team.name)) {
            throw new Error("Player must not be FA, RFA, or on Waivers.")
        }
        const playerInput = new PlayerInput();
        const team = player.team;

        playerInput.team = "Waivers"
        playerInput.role = Role.NONE;

        await this.playerService.updatePlayer(playerInput,player.id);
        await team.players.loadItems();


        return team;
    }

    async signPlayerToTeam(player: Player, team: Team, role: Role): Promise<Team> {
        if (player.team.name !== "FA") {
            throw new Error("Player must be a free agent in order to be signed.")
        }
        const extraSalary =  await this.teamService.getExtraSalaryCap(team, player.league);

        if (extraSalary < player.salary){
            throw new Error("Team lacks salary space to sign player.")
        }

        const playerInput = new PlayerInput();

        playerInput.team = team.name;
        playerInput.role = role;

        await this.playerService.updatePlayer(playerInput,player.id);
        await team.players.loadItems();

        return team;
    }

}