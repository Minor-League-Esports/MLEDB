import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import { Player } from "../../models/db/Player/Player.type";
import { FranchiseStaff } from "../../models/db/Enums/FranchiseStaff";
import { Team } from "../../models/db/Team/Team.type";
import { ITeamToCaptainService } from "../TeamToCaptain/TeamToCaptainService";
import { League } from "../../models/db/Enums/League";
import { Mode } from "../../models/db/Enums/Mode";
import { ITeamService } from "../Team/TeamService";
import {EntityData} from "@mikro-orm/core";

export type PositionResolvable = string | number;

export interface IFranchiseStaffService {
    getAllFranchiseStaff(team: Team): Promise<Array<Player>>;

    getAssitantGeneralManagers(team: Team): Promise<Array<Player>>;

    getCaptains(team: Team): Promise<Array<Player>>;

    getModeByAgm(player: Player): Promise<Mode | undefined>;

    getLeagueByCaptain(player: Player): Promise<League | undefined>;

    getPositionsByPlayer(team: Team, player: Player): Promise<Array<FranchiseStaff>>;
    
    getFranchiseStaffMap(team: Team): Promise<FranchiseStaffMap>;

    removePlayerFromFranchiseStaff(player: Player, team: Team): Promise<void>;

    assignFranchiseStaff(team: Team, player: Player, position: FranchiseStaff): Promise<void>;

    unassignFranchiseStaff(team: Team, position: FranchiseStaff): Promise<void>;

    resolvePosition(data: PositionResolvable): Promise<FranchiseStaff | undefined>;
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
            const foundationTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.FOUNDATION).catch(()=>undefined);
            const academyTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.ACADEMY).catch(()=>undefined);
            const championTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.CHAMPION).catch(()=>undefined);
            const masterTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.MASTER).catch(()=>undefined);
            const premierTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League.PREMIER).catch(()=>undefined);

            if (foundationTeamToCaptain?.player) captains.push(foundationTeamToCaptain.player);
            if (academyTeamToCaptain?.player) captains.push(academyTeamToCaptain.player);
            if (championTeamToCaptain?.player) captains.push(championTeamToCaptain.player);
            if (masterTeamToCaptain?.player) captains.push(masterTeamToCaptain.player);
            if (premierTeamToCaptain?.player) captains.push(premierTeamToCaptain.player);
        }
        return captains;
    }

    async getModeByAgm(player: Player): Promise<Mode | undefined> {
        if (player.id === player.team.doublesAssistantGeneralManager?.id) {
            return Mode.DOUBLES;
        }
        if (player.id === player.team.standardAssistantGeneralManager?.id) {
            return Mode.STANDARD;
        }
    }

    async getLeagueByCaptain(player: Player): Promise<League | undefined> {
        for (const league of [League.PREMIER, League.MASTER, League.CHAMPION, League.ACADEMY, League.FOUNDATION]) {
            const captain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(player.team.name, League.FOUNDATION).catch(() => undefined);
            if (captain && captain.id === player.id) {
                return league;
            }
        }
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

                if (position === FranchiseStaff.ASSISTANT_GENERAL_MANAGER) {
                    await this.unassignFranchiseStaff(team, position, await this.resolveAgmMode(team, player));
                }
                else if (position === FranchiseStaff.CAPTAIN) {
                    await this.unassignFranchiseStaff(team, position, await this.resolveCaptainLeague(team, player));
                }
                else {
                    await this.unassignFranchiseStaff(team, position);
                }
            }
        }
    }

    async assignFranchiseStaff(team: Team, player: Player, position: FranchiseStaff): Promise<void> {
        switch (position) {
            case FranchiseStaff.FRANCHISE_MANAGER:
                team.franchiseManager = player;
                break;
            case FranchiseStaff.GENERAL_MANAGER:
                team.generalManager = player;
                break;
            case FranchiseStaff.ASSISTANT_GENERAL_MANAGER:
                await this.assignAssistantGeneralManager(team, player);
                break;
            case FranchiseStaff.CAPTAIN:
                await this.assignCaptain(team, player);
                break;
        }

        await this.teamService.updateTeam(team, team.name);
    }

    async unassignFranchiseStaff(team: Team, position: FranchiseStaff, staffDesignation?: StaffDesignation): Promise<void> {
        const teamInput: EntityData<Team> = {};
        
        switch (position) {
            case FranchiseStaff.FRANCHISE_MANAGER: {
                console.log("UNASSIGN FM");
                teamInput.franchiseManager = undefined;
                break;
            }
            case FranchiseStaff.GENERAL_MANAGER: {
                console.log("UNASSIGN GM");
                teamInput.generalManager = undefined;
                break;
            }
            case FranchiseStaff.ASSISTANT_GENERAL_MANAGER: {
                console.log("UNASSIGN AGM");
                switch (staffDesignation) {
                    case Mode.DOUBLES: {
                        teamInput.doublesAssistantGeneralManager = undefined;
                        break;
                    }
                    case Mode.STANDARD: {
                        teamInput.standardAssistantGeneralManager = undefined;
                        break;
                    }
                    default: throw new Error(`Could not unassign assistant general manager from team=${team} and mode=${staffDesignation}`);
                }
                break;
            }
            case FranchiseStaff.CAPTAIN: {
                console.log("UNASSIGN CAPT");
                await this.unassignCaptain(team, staffDesignation as League);
                break;
            }
            case FranchiseStaff.PR_SUPPORT: {
                console.log("UNASSIGN PR");
                team.prSupport = undefined;
                break;
            }
            default: throw new Error(`Could not unassign franchise staff position ${position} from team ${team} (staffDesignation?=${staffDesignation})`);
        }
        await this.teamService.updateTeam(teamInput, team.name);
    }

    async assignAssistantGeneralManager(team: Team, player: Player): Promise<Array<Player>> {
        switch (await this.resolveNewAgmMode(team)) {
            case Mode.DOUBLES:
                team.doublesAssistantGeneralManager = player;
                await this.teamService.updateTeam(team, team.name);
                break;
            
            case Mode.STANDARD:
                team.standardAssistantGeneralManager = player;
                await this.teamService.updateTeam(team, team.name);
                break;
        }

        return this.getAssitantGeneralManagers(team);
    }

    async assignCaptain(team: Team, player: Player): Promise<Array<Player>> {
        const league = await this.resolveNewCaptainLeague(team);
        if (league) {
            await this.teamToCaptainService.createTeamToCaptain({
                team: team.name,
                player: player.id,
                league: league
            });
        }

        return this.getCaptains(team);
    }

    async unassignCaptain(team: Team, league: League): Promise<void> {
        const ttc = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, league);
        if(ttc) {
            await this.teamToCaptainService.deleteTeamToCaptain(ttc.id);
        }
    }

    async resolveNewCaptainLeague(team: Team): Promise<League | undefined> {
        const captains = await this.getCaptains(team);
        switch (true) {
            case !captains.find(e => e.league === League.PREMIER):
                return League.PREMIER;

            case !captains.find(e => e.league === League.MASTER):
                return League.MASTER;

            case !captains.find(e => e.league === League.CHAMPION):
                return League.CHAMPION;

            case !captains.find(e => e.league === League.ACADEMY):
                return League.ACADEMY;

            case !captains.find(e => e.league === League.FOUNDATION):
                return League.FOUNDATION;
        }
    }

    async resolveCaptainLeague(team: Team, player: Player): Promise<League | undefined> {
        const ttcs = await this.teamToCaptainService.getTeamToCaptains({team: {name: team.name}});
        return ttcs.find(e => e.player?.id === player.id)?.league;
    }

    async resolveNewAgmMode(team: Team): Promise<Mode | undefined> {
        switch (true) {
            case !team.doublesAssistantGeneralManager:
                return Mode.DOUBLES;

            case !team.standardAssistantGeneralManager:
                return Mode.STANDARD;
        }
    }

    async resolveAgmMode(team: Team, player: Player): Promise<Mode | undefined> {
        switch (true) {
            case team.doublesAssistantGeneralManager?.id === player.id:
                return Mode.DOUBLES;

            case team.standardAssistantGeneralManager?.id === player.id:
                return Mode.STANDARD;
        }
    }

    async resolvePosition(data: PositionResolvable): Promise<FranchiseStaff | undefined> {
        if (typeof data === "string") {
            data = data.toLowerCase();
        }
        switch (data) {
            case "f":
            case "fm":
            case "franchise":
            case "franchise manager":
            case FranchiseStaff.FRANCHISE_MANAGER:
                return FranchiseStaff.FRANCHISE_MANAGER;

            case "g":
            case "gm":
            case "general":
            case "general manager":
            case FranchiseStaff.GENERAL_MANAGER:
                return FranchiseStaff.GENERAL_MANAGER;

            case "a":
            case "agm":
            case "assistant":
            case "assistant general manager":
            case FranchiseStaff.ASSISTANT_GENERAL_MANAGER:
                return FranchiseStaff.ASSISTANT_GENERAL_MANAGER;

            case "c":
            case "captain":
            case FranchiseStaff.CAPTAIN:
                return FranchiseStaff.CAPTAIN;

            case "p":
            case "pr":
            case "pr support":
            case FranchiseStaff.PR_SUPPORT:
                return FranchiseStaff.PR_SUPPORT;
        }
    }
}

export type StaffDesignation = Mode | League;

// Player ID -> FranchiseStaff positions
export interface FranchiseStaffMap {
    [key: number]: FranchiseStaff[];
}