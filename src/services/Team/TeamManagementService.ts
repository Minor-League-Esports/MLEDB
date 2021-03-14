import { inject, injectable } from "inversify";
import { MikroORM } from "@mikro-orm/core";
import { League } from "../../models/db/Enums/League";
import { Mode } from "../../models/db/Enums/Mode";
import { Player } from "../../models/db/Player/Player.type";
import { Team } from "../../models/db/Team/Team.type";
import { TYPES } from "../types";
import { ITeamToCaptainService } from "../TeamToCaptain/TeamToCaptainService";
import { TeamToCaptain } from "../../models/db/TeamToCaptain/TeamToCaptain.type";
import { TeamToCaptainInput } from "../../models/db/TeamToCaptain/TeamToCaptain.inputs";


export interface ITeamManagementService {
    assignFranchiseManager(team: Team, player?: Player): Promise<Team>;

    removeFranchiseManager(team: Team): Promise<Team>;

    assignGeneralManager(team: Team, player?: Player): Promise<Team>;

    removeGeneralManager(team: Team): Promise<Team>;

    assignAssistantGeneralManager(team: Team, mode: Mode, player?: Player): Promise<Team>;

    removeAssistantGeneralManager(team: Team, mode: Mode): Promise<Team>;

    assignCaptain(team: Team, league: League, player?: Player): Promise<Team>;

    removeCaptain(team: Team, league: League): Promise<Team>;
}

@injectable()
export class TeamManagementService implements ITeamManagementService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.TeamToCaptainService) teamToCaptainService: ITeamToCaptainService;
    async assignFranchiseManager(team: Team, player?: Player): Promise<Team> {
        team.franchiseManager = player;
        await this.orm.em.persistAndFlush(team);
        return team;
    }

    async removeFranchiseManager(team: Team): Promise<Team> {
        team.franchiseManager = undefined;
        await this.orm.em.persistAndFlush(team);
        return team;
    }

    async assignGeneralManager(team: Team, player?: Player): Promise<Team> {
        team.generalManager = player;
        await this.orm.em.persistAndFlush(team);
        return team;
    }

    async removeGeneralManager(team: Team): Promise<Team> {
        team.generalManager = undefined;
        await this.orm.em.persistAndFlush(team);
        return team;
    }

    async assignAssistantGeneralManager(team: Team, mode: Mode, player?: Player): Promise<Team> {
        if (mode == Mode.DOUBLES) {
            team.doublesAssistantGeneralManager = player;
        } else if (mode == Mode.STANDARD) {
            team.standardAssistantGeneralManager = player;
        } else {
            throw new Error("Mode is invalid, must be doubles or standard.");
        }
        await this.orm.em.persistAndFlush(team);
        return team;

    }

    async removeAssistantGeneralManager(team: Team, mode: Mode): Promise<Team> {
        if (mode == Mode.DOUBLES) {
            team.doublesAssistantGeneralManager = undefined;
        } else if (mode == Mode.STANDARD) {
            team.standardAssistantGeneralManager = undefined;
        } else {
            throw new Error("Mode is invalid, must be doubles or standard.");
        }
        await this.orm.em.persistAndFlush(team);
        return team;
    }

    async assignCaptain(team: Team, league: League, player: Player): Promise<Team> {
        const teamToCaptainInput = new TeamToCaptainInput();
        teamToCaptainInput.league = league;
        teamToCaptainInput.player = player.id;
        teamToCaptainInput.team = team.name;
        const captain: TeamToCaptain | null = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, league);
        if (!captain) {
            await this.teamToCaptainService.createTeamToCaptain(teamToCaptainInput);
        } else {
            await this.teamToCaptainService.updateTeamToCaptain(teamToCaptainInput, captain.id);
        }
        await team.captains.loadItems();
        return team;
    }

    async removeCaptain(team: Team, league: League): Promise<Team> {
        const teamToCaptainInput = new TeamToCaptainInput();
        teamToCaptainInput.league = league;
        teamToCaptainInput.player = undefined;
        teamToCaptainInput.team = team.name;
        const captain: TeamToCaptain | null = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, league);
        if(!captain?.player){
            throw new Error(`The ${league.toLowerCase()} ${team.name} do not have a captain.`);
        } else {
            try{
                await this.teamToCaptainService.updateTeamToCaptain(teamToCaptainInput, captain.id);
            } catch(e) {
                throw new Error("Player already has a captain position, remove them from their current position before assigning a new one.");
            }
        }
        await team.captains.loadItems();
        return team;
    }
}