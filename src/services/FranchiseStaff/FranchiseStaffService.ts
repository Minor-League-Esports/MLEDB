import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {Player} from "../../models/db/Player/Player.type";
import {FranchiseStaff} from "../../models/db/Enums/FranchiseStaff";
import {Team} from "../../models/db/Team/Team.type";
import {ITeamToCaptainService} from "../TeamToCaptain/TeamToCaptainService";
import {League} from "../../models/db/Enums/League";
import {Mode} from "../../models/db/Enums/Mode";
import {ITeamService} from "../Team/TeamService";
import {EntityData} from "@mikro-orm/core";
import {TeamToCaptain} from "../../models/db/TeamToCaptain/TeamToCaptain.type";

export type PositionResolvable = string | number;

export type FranchiseStaffCombinations = {
    [key in FranchiseStaff]: Array<FranchiseStaff>;
};

export interface IFranchiseStaffService {
    legalPositionsAtPosition: FranchiseStaffCombinations;
    
    isFranchiseStaff(player: Player): Promise<boolean>;

    getHighestStaffPosition(team: Team, player: Player): Promise<FranchiseStaff>;

    getAllFranchiseStaff(team: Team): Promise<Array<Player>>;

    getAssitantGeneralManagers(team: Team): Promise<Array<Player>>;

    getCaptains(team: Team): Promise<Array<Player>>;

    getTeamToCaptains(team: Team): Promise<Array<TeamToCaptain>>;

    getModeByAgm(player: Player): Promise<Mode | undefined>;

    getLeagueByCaptain(team: Team, player: Player): Promise<League | undefined>;

    getPositionsByPlayer(team: Team, player: Player): Promise<Array<FranchiseStaff>>;
    
    getFranchiseStaffMap(team: Team): Promise<FranchiseStaffMap>;

    canAppointPosition(author: Player, team: Team, position: FranchiseStaff): Promise<boolean>;

    canDismissPlayer(author: Player, dismissee: Player, team: Team): Promise<boolean>;

    removePlayerFromFranchiseStaff(player: Player, team: Team): Promise<Team>;

    assignFranchiseStaff(team: Team, player: Player, position: FranchiseStaff): Promise<Team>;

    unassignFranchiseStaff(team: Team, position: FranchiseStaff, player: Player): Promise<Team>;

    resolvePosition(data: PositionResolvable): Promise<FranchiseStaff | undefined>;
}

@injectable()
export class FranchiseStaffService implements IFranchiseStaffService {
    @inject(TYPES.TeamToCaptainService) teamToCaptainService: ITeamToCaptainService;
    @inject(TYPES.TeamService) teamService: ITeamService;

    legalPositionsAtPosition: FranchiseStaffCombinations = {
        [FranchiseStaff.FRANCHISE_MANAGER]: [
            FranchiseStaff.GENERAL_MANAGER
        ],
        [FranchiseStaff.GENERAL_MANAGER]: [
            FranchiseStaff.FRANCHISE_MANAGER,
            FranchiseStaff.PR_SUPPORT
        ],
        [FranchiseStaff.ASSISTANT_GENERAL_MANAGER]: [
            FranchiseStaff.PR_SUPPORT
        ],
        [FranchiseStaff.CAPTAIN]: [
            FranchiseStaff.PR_SUPPORT
        ],
        [FranchiseStaff.PR_SUPPORT]: [
            FranchiseStaff.GENERAL_MANAGER,
            FranchiseStaff.ASSISTANT_GENERAL_MANAGER,
            FranchiseStaff.CAPTAIN
        ],
        [FranchiseStaff.NONE]: [
            FranchiseStaff.FRANCHISE_MANAGER,
            FranchiseStaff.GENERAL_MANAGER,
            FranchiseStaff.ASSISTANT_GENERAL_MANAGER,
            FranchiseStaff.CAPTAIN,
            FranchiseStaff.PR_SUPPORT
        ]
    };

    async isFranchiseStaff(player: Player): Promise<boolean> {
        const staff = await this.getAllFranchiseStaff(player.team);
        return Boolean(staff.find(e => e.id === player.id));
    }

    async getHighestStaffPosition(team: Team, player: Player): Promise<FranchiseStaff> {
        const staff = {
            [team.franchiseManager?.id ?? ""]: FranchiseStaff.FRANCHISE_MANAGER,
            [team.generalManager?.id ?? ""]: FranchiseStaff.GENERAL_MANAGER,
            [team.standardAssistantGeneralManager?.id ?? ""]: FranchiseStaff.ASSISTANT_GENERAL_MANAGER,
            [team.doublesAssistantGeneralManager?.id ?? ""]: FranchiseStaff.ASSISTANT_GENERAL_MANAGER
        };
        const captains = await this.getCaptains(team);
        for (const c of captains) {
            staff[c.id] = FranchiseStaff.CAPTAIN;
        }
        staff[team.prSupport?.id ?? ""] = FranchiseStaff.PR_SUPPORT;
        return staff[player.id] ?? FranchiseStaff.NONE;
    }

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

    async getTeamToCaptains(team: Team): Promise<Array<TeamToCaptain>> {
        return await this.teamToCaptainService.getTeamToCaptains({team: {name: team.name} }, false);
    }

    async getModeByAgm(player: Player): Promise<Mode | undefined> {
        if (player.id === player.team.doublesAssistantGeneralManager?.id) {
            return Mode.DOUBLES;
        }
        if (player.id === player.team.standardAssistantGeneralManager?.id) {
            return Mode.STANDARD;
        }
    }

    async getLeagueByCaptain(team: Team, player: Player): Promise<League | undefined> {
        for (const league of [League.PREMIER, League.MASTER, League.CHAMPION, League.ACADEMY, League.FOUNDATION]) {
            const captain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, league).catch(() => undefined);
            console.log("_______________________");
            console.log("_______________________");
            console.log("_______________________");
            console.log(captain?.player.id, player.id, player);
            if (captain && captain.player.id === player.id) {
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

    async canAppointPosition(author: Player, team: Team, position: FranchiseStaff): Promise<boolean> {
        const authorPosition = await this.getHighestStaffPosition(team, author);
        console.log("|||||||||||||||||||||");
        console.log("|||||||||||||||||||||");
        console.log("|||||||||||||||||||||");
        console.log(authorPosition, position);
        return (authorPosition) < position &&
            [
                FranchiseStaff.FRANCHISE_MANAGER,
                FranchiseStaff.GENERAL_MANAGER,
                FranchiseStaff.ASSISTANT_GENERAL_MANAGER
            ].includes(authorPosition);
    }

    async canDismissPlayer(author: Player, dismissee: Player, team: Team): Promise<boolean> {
        const [authorPosition, dismisseePosition] = await Promise.all([
            this.getHighestStaffPosition(team, author),
            this.getHighestStaffPosition(team, dismissee)
        ]);
        console.log("|||||||||||||||||||||");
        console.log("|||||||||||||||||||||");
        console.log("|||||||||||||||||||||");
        console.log(authorPosition, dismisseePosition);
        return authorPosition < dismisseePosition &&
            [
                FranchiseStaff.FRANCHISE_MANAGER,
                FranchiseStaff.GENERAL_MANAGER,
                FranchiseStaff.ASSISTANT_GENERAL_MANAGER
            ].includes(authorPosition);
    }

    async removePlayerFromFranchiseStaff(player: Player, team: Team): Promise<Team> {
        const staffMap = await this.getFranchiseStaffMap(team);
        // If player is on staff, remove them from every position they have
        if (Object.keys(staffMap).includes(player.id.toString())) {
            const positions = await this.getPositionsByPlayer(team, player);
            for (const position of positions) {
                team = await this.unassignFranchiseStaff(team, position, player);
            }
        }
        return team;
    }

    async assignFranchiseStaff(team: Team, player: Player, position: FranchiseStaff): Promise<Team> {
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

        return await this.teamService.updateTeam(team, team.name);
    }

    async unassignFranchiseStaff(team: Team, position: FranchiseStaff, player: Player): Promise<Team> {
        switch (position) {
            case FranchiseStaff.FRANCHISE_MANAGER: {
                team.franchiseManager = null;
                break;
            }
            case FranchiseStaff.GENERAL_MANAGER: {
                team.generalManager = null;
                break;
            }
            case FranchiseStaff.ASSISTANT_GENERAL_MANAGER: {
                const mode = await this.getModeByAgm(player);
                switch (mode) {
                    case Mode.DOUBLES: {
                        team.doublesAssistantGeneralManager = null;
                        break;
                    }
                    case Mode.STANDARD: {
                        team.standardAssistantGeneralManager = null;
                        break;
                    }
                    default: throw new Error(`Could not unassign assistant general manager from team=${team} and mode=${mode}`);
                }
                break;
            }
            case FranchiseStaff.CAPTAIN: {
                const league = await this.getLeagueByCaptain(team, player);
                console.log("====================");
                console.log("====================");
                console.log("====================");
                console.log(league);
                if (league) {
                    await this.unassignCaptain(team, league);
                }
                break;
            }
            case FranchiseStaff.PR_SUPPORT: {
                team.prSupport = null;
                break;
            }
            default: throw new Error(`Could not unassign player ${player.name} from franchise staff position ${position} on team ${team}.`);
        }
        return await this.teamService.flushTeam(team);

    }

    async assignAssistantGeneralManager(team: Team, player: Player): Promise<Array<Player>> {
        const teamInput: EntityData<Team> = {};
        switch (await this.resolveNewAgmMode(team)) {
            case Mode.DOUBLES:
                teamInput.doublesAssistantGeneralManager = player;
                await this.teamService.updateTeam(teamInput, team.name);
                break;
            
            case Mode.STANDARD:
                teamInput.standardAssistantGeneralManager = player;
                await this.teamService.updateTeam(teamInput, team.name);
                break;
        }

        return this.getAssitantGeneralManagers(team);
    }

    async assignCaptain(team: Team, player: Player): Promise<Array<Player>> {
        const league = await this.resolveNewCaptainLeague(team);
        if (league) {
            await this.teamToCaptainService.createTeamToCaptain({
                team: team,
                player: player,
                league: league
            });
        }

        return this.getCaptains(team);
    }

    async unassignCaptain(team: Team, league: League): Promise<void> {
        const ttc = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, league);
        console.log("!!!!!!!!!!!!!!!!!!!!");
        console.log("!!!!!!!!!!!!!!!!!!!!");
        console.log("!!!!!!!!!!!!!!!!!!!!");
        console.log(ttc);
        if(ttc) {
            await this.teamToCaptainService.deleteTeamToCaptain(ttc.id);
        }
    }

    async resolveNewCaptainLeague(team: Team): Promise<League | undefined> {
        const teamToCaptains = await this.getTeamToCaptains(team);
        const occupiedLeagues = teamToCaptains.map(ttc => ttc.league);

        for (const league of [League.FOUNDATION, League.ACADEMY, League.CHAMPION, League.MASTER, League.PREMIER]) {
            if(!occupiedLeagues.includes(league)) return league as League;
        }
        return undefined;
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