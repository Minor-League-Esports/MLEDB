
import {inject, injectable} from "inversify";
import {Fixture} from "../../models/db/Fixture/Fixture.type";
import {FixtureInput, FixtureQuery} from "../../models/db/Fixture/Fixture.inputs";
import {TYPES} from "../types";
import {MikroORM, Populate} from "@mikro-orm/core";
import { Player } from "../../models/db/Player/Player.type";
import { FranchiseStaff } from "../../models/db/Enums/FranchiseStaff";
import { Team } from "../../models/db/Team/Team.type";
import { ITeamToCaptainService } from "../TeamToCaptain/TeamToCaptainService";
import { TeamToCaptainQuery } from "../../models/db/TeamToCaptain/TeamToCaptain.inputs";
import { TeamToCaptain } from "../../models/db/TeamToCaptain/TeamToCaptain.type";
import { League } from "../../models/db/Enums/League";
import { TeamMember } from "discord.js";
import { Mode } from "../../models/db/Enums/Mode";
import { ITeamService } from "../Team/TeamService";


export interface IFranchiseStaffService {
    getAllFranchiseStaff(team: Team): Promise<Array<Player>>;

    getAssitantGeneralManagers(team: Team): Promise<Array<Player>>;

    getCaptains(team: Team): Promise<Array<Player>>;

    getPositionsByPlayer(team: Team, player: Player): Promise<Array<FranchiseStaff>>;
    
    getFranchiseStaffMap(team: Team): Promise<FranchiseStaffMap>;

    removePlayerFromFranchiseStaff(player: Player, team: Team): Promise<void>;

    unassignFranchiseStaff(team: Team, position: FranchiseStaff): Promise<void>;
}

@injectable()
export class FranchiseStaffService implements IFranchiseStaffService {
    @inject(TYPES.TeamToCaptainService) teamToCaptainService: ITeamToCaptainService;
    @inject(TYPES.TeamService) teamService: ITeamService;

    async getAllFranchiseStaff(team: Team): Promise<Array<Player>> {
        const staff = [];
        if (team.franchiseManager) staff.push(team.franchiseManager);
        if (team.generalManager) staff.push(team.generalManager);
        staff.push(...(await this.getAssitantGeneralManagers(team)));
        staff.push(...(await this.getCaptains(team)));
        if (team.prSupport) staff.push(team.prSupport);

        return staff;
    }

    async getAssitantGeneralManagers(team: Team): Promise<Array<Player>> {
        const agms = [];
        if (team.doublesAssistantGeneralManager) agms.push(team.doublesAssistantGeneralManager);
        if (team.standardAssistantGeneralManager) agms.push(team.standardAssistantGeneralManager);
        return agms;
    }

    async getCaptains(team: Team): Promise<Array<Player>> {
        const captains = [];
        if (team.captains) {
            const foundationTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.FOUNDATION);
            const academyTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.ACADEMY);
            const championTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.CHAMPION);
            const masterTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.MASTER);
            const premierTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.PREMIER);

            if (foundationTeamToCaptain?.player) captains.push(foundationTeamToCaptain.player);
            if (academyTeamToCaptain?.player) captains.push(academyTeamToCaptain.player);
            if (championTeamToCaptain?.player) captains.push(championTeamToCaptain.player);
            if (masterTeamToCaptain?.player) captains.push(masterTeamToCaptain.player);
            if (premierTeamToCaptain?.player) captains.push(premierTeamToCaptain.player);
        }
        return captains;
    }

    async getPositionsByPlayer(team: Team, player: Player): Promise<Array<FranchiseStaff>> {
        const positions: FranchiseStaff[] = [];

        if (team.franchiseManager?.id === player.id) positions.push(FranchiseStaff.FRANCHISE_MANAGER);
        if (team.generalManager?.id === player.id) positions.push(FranchiseStaff.GENERAL_MANAGER);
        if (team.doublesAssistantGeneralManager?.id === player.id ||
            team.standardAssistantGeneralManager?.id === player.id) positions.push(FranchiseStaff.ASSISTANT_GENERAL_MANAGER);
        const captainIds = (await this.getCaptains(team)).map(player => player.id);
        if (captainIds.includes(player.id)) positions.push(FranchiseStaff.CAPTAIN);
        if (team.prSupport?.id === player.id) positions.push(FranchiseStaff.PR_SUPPORT);

        return positions;
    }

    async getFranchiseStaffMap(team: Team): Promise<FranchiseStaffMap> {
        const staffMap: FranchiseStaffMap = {};

        const staff = await this.getAllFranchiseStaff(team);
        for (const player of staff) {
            const positions = await this.getPositionsByPlayer(team, player);
            staffMap[player.id] = positions;
        }
        
        return staffMap;
    }

    async removePlayerFromFranchiseStaff(player: Player, team: Team): Promise<void> {
        console.log(`Removing ${player.name} from ${team.name} franchise staff`);
        const staffMap = await this.getFranchiseStaffMap(team);

        // If player is on staff, remove them from every position they have
        if (Object.keys(staffMap).includes(player.id.toString())) {
            const positions = await this.getPositionsByPlayer(team, player);
            for (const position of positions) {
                console.log(`Removing ${player.name} from ${position}`);
                this.unassignFranchiseStaff(team, position);
            }
        }
    }

    async unassignFranchiseStaff(team: Team, position: FranchiseStaff, staffDesignation?: StaffDesignation): Promise<void> {
        switch (position) {
            case FranchiseStaff.FRANCHISE_MANAGER: {
                team.franchiseManager = undefined;
                break;
            }
            case FranchiseStaff.GENERAL_MANAGER: {
                team.generalManager = undefined;
                break;
            }
            case FranchiseStaff.ASSISTANT_GENERAL_MANAGER: {
                await this.unassignAssistantGeneralManager(team, staffDesignation as Mode);
                break;
            }
            case FranchiseStaff.CAPTAIN: {
                await this.unassignCaptain(team, staffDesignation as League);
                break;
            }
            case FranchiseStaff.PR_SUPPORT: {
                team.prSupport = undefined;
                break;
            }
            default: throw new Error(`Could not unassign franchise staff position ${position} from team ${team} (staffDesignation?=${staffDesignation})`);
        }
        this.teamService.updateTeam(team, team.name);
    }

    async unassignAssistantGeneralManager(team: Team, mode: Mode): Promise<void> {
        switch (mode) {
            case Mode.DOUBLES: {
                team.doublesAssistantGeneralManager = undefined;
                break;
            }
            case Mode.STANDARD: {
                team.standardAssistantGeneralManager = undefined;
                break;
            }
            default: throw new Error(`Could not unassign assistant general manager from team=${team} and mode=${mode}`);
        }
        this.teamService.updateTeam(team, team.name);
    }

    // TODO handle unassigning captains //////////////////////////////////////////////////////////////////////////
    async unassignCaptain(team: Team, league: League): Promise<void> {
        switch (league) {
            case League.FOUNDATION: {

                break;
            }
            case League.ACADEMY: {

                break;
            }
            case League.CHAMPION: {

                break;
            }
            case League.MASTER: {

                break;
            }
            case League.PREMIER: {

                break;
            }
            default: throw new Error(`Could not unassign captain from team=${team} and league=${league}`);
        }
    }
    // TODO ////////////////////////////////////////////////////////////////////////////////////////////////////
}

export type StaffDesignation = Mode | League;

// Player ID -> FranchiseStaff positions
export interface FranchiseStaffMap {
    [key: number]: FranchiseStaff[];
};