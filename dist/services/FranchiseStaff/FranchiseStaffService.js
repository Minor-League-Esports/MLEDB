"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FranchiseStaffService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
const FranchiseStaff_1 = require("../../models/db/Enums/FranchiseStaff");
const League_1 = require("../../models/db/Enums/League");
const Mode_1 = require("../../models/db/Enums/Mode");
let FranchiseStaffService = class FranchiseStaffService {
    constructor() {
        /**
         * All other positions you can hold, at the provided position.
         */
        this.positionCanAlsoHold = {
            [FranchiseStaff_1.FranchiseStaff.FRANCHISE_MANAGER]: [
                FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER
            ],
            [FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER]: [
                FranchiseStaff_1.FranchiseStaff.FRANCHISE_MANAGER,
                FranchiseStaff_1.FranchiseStaff.PR_SUPPORT
            ],
            [FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER]: [
                FranchiseStaff_1.FranchiseStaff.PR_SUPPORT
            ],
            [FranchiseStaff_1.FranchiseStaff.CAPTAIN]: [
                FranchiseStaff_1.FranchiseStaff.PR_SUPPORT
            ],
            [FranchiseStaff_1.FranchiseStaff.PR_SUPPORT]: [
                FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER,
                FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER,
                FranchiseStaff_1.FranchiseStaff.CAPTAIN
            ],
            [FranchiseStaff_1.FranchiseStaff.NONE]: [
                FranchiseStaff_1.FranchiseStaff.FRANCHISE_MANAGER,
                FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER,
                FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER,
                FranchiseStaff_1.FranchiseStaff.CAPTAIN,
                FranchiseStaff_1.FranchiseStaff.PR_SUPPORT
            ]
        };
        /**
         * All positions you are allowed to sign / dismiss at the provided position.
         */
        this.positionCanAffect = {
            [FranchiseStaff_1.FranchiseStaff.FRANCHISE_MANAGER]: [
                FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER,
                FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER,
                FranchiseStaff_1.FranchiseStaff.CAPTAIN,
                FranchiseStaff_1.FranchiseStaff.PR_SUPPORT,
                FranchiseStaff_1.FranchiseStaff.NONE
            ],
            [FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER]: [
                FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER,
                FranchiseStaff_1.FranchiseStaff.CAPTAIN,
                FranchiseStaff_1.FranchiseStaff.NONE
            ],
            [FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER]: [
                FranchiseStaff_1.FranchiseStaff.CAPTAIN,
                FranchiseStaff_1.FranchiseStaff.NONE
            ],
            [FranchiseStaff_1.FranchiseStaff.CAPTAIN]: [],
            [FranchiseStaff_1.FranchiseStaff.PR_SUPPORT]: [],
            [FranchiseStaff_1.FranchiseStaff.NONE]: []
        };
    }
    async isFranchiseStaff(player) {
        const staff = await this.getAllFranchiseStaff(player.team);
        return Boolean(staff.find(e => e.id === player.id));
    }
    async getHighestStaffPosition(team, player) {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l;
        const staff = {
            [(_b = (_a = team.franchiseManager) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : ""]: FranchiseStaff_1.FranchiseStaff.FRANCHISE_MANAGER,
            [(_d = (_c = team.generalManager) === null || _c === void 0 ? void 0 : _c.id) !== null && _d !== void 0 ? _d : ""]: FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER,
            [(_f = (_e = team.standardAssistantGeneralManager) === null || _e === void 0 ? void 0 : _e.id) !== null && _f !== void 0 ? _f : ""]: FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER,
            [(_h = (_g = team.doublesAssistantGeneralManager) === null || _g === void 0 ? void 0 : _g.id) !== null && _h !== void 0 ? _h : ""]: FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER
        };
        const captains = await this.getCaptains(team);
        for (const c of captains) {
            staff[c.id] = FranchiseStaff_1.FranchiseStaff.CAPTAIN;
        }
        staff[(_k = (_j = team.prSupport) === null || _j === void 0 ? void 0 : _j.id) !== null && _k !== void 0 ? _k : ""] = FranchiseStaff_1.FranchiseStaff.PR_SUPPORT;
        return (_l = staff[player.id]) !== null && _l !== void 0 ? _l : FranchiseStaff_1.FranchiseStaff.NONE;
    }
    async getAllFranchiseStaff(team) {
        const staff = [];
        if (team.franchiseManager)
            staff.push(team.franchiseManager);
        if (team.generalManager)
            staff.push(team.generalManager);
        staff.push(...(await this.getAssitantGeneralManagers(team)));
        staff.push(...(await this.getCaptains(team)));
        if (team.prSupport)
            staff.push(team.prSupport);
        return staff;
    }
    async getAssitantGeneralManagers(team) {
        const agms = [];
        if (team.doublesAssistantGeneralManager)
            agms.push(team.doublesAssistantGeneralManager);
        if (team.standardAssistantGeneralManager)
            agms.push(team.standardAssistantGeneralManager);
        return agms;
    }
    async getCaptains(team) {
        const captains = [];
        if (team.captains) {
            const foundationTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League_1.League.FOUNDATION).catch(() => undefined);
            const academyTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League_1.League.ACADEMY).catch(() => undefined);
            const championTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League_1.League.CHAMPION).catch(() => undefined);
            const masterTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League_1.League.MASTER).catch(() => undefined);
            const premierTeamToCaptain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, League_1.League.PREMIER).catch(() => undefined);
            if (foundationTeamToCaptain === null || foundationTeamToCaptain === void 0 ? void 0 : foundationTeamToCaptain.player)
                captains.push(foundationTeamToCaptain.player);
            if (academyTeamToCaptain === null || academyTeamToCaptain === void 0 ? void 0 : academyTeamToCaptain.player)
                captains.push(academyTeamToCaptain.player);
            if (championTeamToCaptain === null || championTeamToCaptain === void 0 ? void 0 : championTeamToCaptain.player)
                captains.push(championTeamToCaptain.player);
            if (masterTeamToCaptain === null || masterTeamToCaptain === void 0 ? void 0 : masterTeamToCaptain.player)
                captains.push(masterTeamToCaptain.player);
            if (premierTeamToCaptain === null || premierTeamToCaptain === void 0 ? void 0 : premierTeamToCaptain.player)
                captains.push(premierTeamToCaptain.player);
        }
        return captains;
    }
    async getTeamToCaptains(team) {
        return await this.teamToCaptainService.getTeamToCaptains({ team: { name: team.name } }, false);
    }
    async getModeByAgm(player, team) {
        var _a, _b;
        const _team = team !== null && team !== void 0 ? team : player.team;
        if (player.id === ((_a = _team.doublesAssistantGeneralManager) === null || _a === void 0 ? void 0 : _a.id)) {
            return Mode_1.Mode.DOUBLES;
        }
        if (player.id === ((_b = _team.standardAssistantGeneralManager) === null || _b === void 0 ? void 0 : _b.id)) {
            return Mode_1.Mode.STANDARD;
        }
    }
    async getLeagueByCaptain(team, player) {
        for (const league of [League_1.League.PREMIER, League_1.League.MASTER, League_1.League.CHAMPION, League_1.League.ACADEMY, League_1.League.FOUNDATION]) {
            const captain = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, league).catch(() => undefined);
            if (captain && captain.player.id === player.id) {
                return league;
            }
        }
    }
    async getPositionsByPlayer(team, player) {
        var _a, _b, _c, _d, _e;
        const positions = [];
        if (((_a = team.franchiseManager) === null || _a === void 0 ? void 0 : _a.id) === player.id)
            positions.push(FranchiseStaff_1.FranchiseStaff.FRANCHISE_MANAGER);
        if (((_b = team.generalManager) === null || _b === void 0 ? void 0 : _b.id) === player.id)
            positions.push(FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER);
        if (((_c = team.doublesAssistantGeneralManager) === null || _c === void 0 ? void 0 : _c.id) === player.id ||
            ((_d = team.standardAssistantGeneralManager) === null || _d === void 0 ? void 0 : _d.id) === player.id)
            positions.push(FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER);
        const captainIds = (await this.getCaptains(team)).map(player => player.id);
        if (captainIds.includes(player.id))
            positions.push(FranchiseStaff_1.FranchiseStaff.CAPTAIN);
        if (((_e = team.prSupport) === null || _e === void 0 ? void 0 : _e.id) === player.id)
            positions.push(FranchiseStaff_1.FranchiseStaff.PR_SUPPORT);
        return positions;
    }
    async getFranchiseStaffMap(team) {
        const staffMap = {};
        const staff = await this.getAllFranchiseStaff(team);
        for (const player of staff) {
            const positions = await this.getPositionsByPlayer(team, player);
            staffMap[player.id] = positions;
        }
        return staffMap;
    }
    async canPositionAffectPosition(pos1, pos2) {
        return this.positionCanAffect[pos1].includes(pos2);
    }
    async removePlayerFromFranchiseStaff(player, team) {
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
    async assignFranchiseStaff(team, player, position) {
        switch (position) {
            case FranchiseStaff_1.FranchiseStaff.FRANCHISE_MANAGER:
                team.franchiseManager = player;
                break;
            case FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER:
                team.generalManager = player;
                break;
            case FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER:
                await this.assignAssistantGeneralManager(team, player);
                break;
            case FranchiseStaff_1.FranchiseStaff.CAPTAIN:
                await this.assignCaptain(team, player);
                break;
            case FranchiseStaff_1.FranchiseStaff.PR_SUPPORT:
                team.prSupport = player;
                break;
        }
        return await this.teamService.updateTeam(team, team.name);
    }
    async unassignFranchiseStaff(team, position, player) {
        switch (position) {
            case FranchiseStaff_1.FranchiseStaff.FRANCHISE_MANAGER: {
                team.franchiseManager = null;
                break;
            }
            case FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER: {
                team.generalManager = null;
                break;
            }
            case FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER: {
                const mode = await this.getModeByAgm(player, team);
                switch (mode) {
                    case Mode_1.Mode.DOUBLES: {
                        team.doublesAssistantGeneralManager = null;
                        break;
                    }
                    case Mode_1.Mode.STANDARD: {
                        team.standardAssistantGeneralManager = null;
                        break;
                    }
                    default: throw new Error(`Could not unassign assistant general manager from team=${team.name} and mode=${mode}`);
                }
                break;
            }
            case FranchiseStaff_1.FranchiseStaff.CAPTAIN: {
                const league = await this.getLeagueByCaptain(team, player);
                if (league) {
                    await this.unassignCaptain(team, league);
                }
                break;
            }
            case FranchiseStaff_1.FranchiseStaff.PR_SUPPORT: {
                team.prSupport = null;
                break;
            }
            default: throw new Error(`Could not unassign player ${player.name} from franchise staff position ${position} on team ${team}.`);
        }
        return await this.teamService.flushTeam(team);
    }
    async assignAssistantGeneralManager(team, player) {
        const teamInput = {};
        switch (await this.resolveNewAgmMode(team)) {
            case Mode_1.Mode.DOUBLES:
                teamInput.doublesAssistantGeneralManager = player;
                await this.teamService.updateTeam(teamInput, team.name);
                break;
            case Mode_1.Mode.STANDARD:
                teamInput.standardAssistantGeneralManager = player;
                await this.teamService.updateTeam(teamInput, team.name);
                break;
        }
        return this.getAssitantGeneralManagers(team);
    }
    async assignCaptain(team, player) {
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
    async unassignCaptain(team, league) {
        const ttc = await this.teamToCaptainService.getTeamToCaptainByTeamNameAndLeague(team.name, league);
        if (ttc) {
            await this.teamToCaptainService.deleteTeamToCaptain(ttc.id);
        }
    }
    async resolveNewCaptainLeague(team) {
        const teamToCaptains = await this.getTeamToCaptains(team);
        const occupiedLeagues = teamToCaptains.map(ttc => ttc.league);
        for (const league of [League_1.League.FOUNDATION, League_1.League.ACADEMY, League_1.League.CHAMPION, League_1.League.MASTER, League_1.League.PREMIER]) {
            if (!occupiedLeagues.includes(league))
                return league;
        }
        return undefined;
    }
    async resolveCaptainLeague(team, player) {
        var _a;
        const ttcs = await this.teamToCaptainService.getTeamToCaptains({ team: { name: team.name } });
        return (_a = ttcs.find(e => { var _a; return ((_a = e.player) === null || _a === void 0 ? void 0 : _a.id) === player.id; })) === null || _a === void 0 ? void 0 : _a.league;
    }
    async resolveNewAgmMode(team) {
        switch (true) {
            case !team.doublesAssistantGeneralManager:
                return Mode_1.Mode.DOUBLES;
            case !team.standardAssistantGeneralManager:
                return Mode_1.Mode.STANDARD;
        }
    }
    async resolveAgmMode(team, player) {
        var _a, _b;
        switch (true) {
            case ((_a = team.doublesAssistantGeneralManager) === null || _a === void 0 ? void 0 : _a.id) === player.id:
                return Mode_1.Mode.DOUBLES;
            case ((_b = team.standardAssistantGeneralManager) === null || _b === void 0 ? void 0 : _b.id) === player.id:
                return Mode_1.Mode.STANDARD;
        }
    }
    async resolvePosition(data) {
        if (typeof data === "string") {
            data = data.toLowerCase();
        }
        switch (data) {
            case "f":
            case "fm":
            case "franchise":
            case "franchise manager":
            case FranchiseStaff_1.FranchiseStaff.FRANCHISE_MANAGER:
                return FranchiseStaff_1.FranchiseStaff.FRANCHISE_MANAGER;
            case "g":
            case "gm":
            case "general":
            case "general manager":
            case FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER:
                return FranchiseStaff_1.FranchiseStaff.GENERAL_MANAGER;
            case "a":
            case "agm":
            case "assistant":
            case "assistant general manager":
            case FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER:
                return FranchiseStaff_1.FranchiseStaff.ASSISTANT_GENERAL_MANAGER;
            case "c":
            case "captain":
            case FranchiseStaff_1.FranchiseStaff.CAPTAIN:
                return FranchiseStaff_1.FranchiseStaff.CAPTAIN;
            case "p":
            case "pr":
            case "pr support":
            case FranchiseStaff_1.FranchiseStaff.PR_SUPPORT:
                return FranchiseStaff_1.FranchiseStaff.PR_SUPPORT;
        }
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.TeamToCaptainService),
    __metadata("design:type", Object)
], FranchiseStaffService.prototype, "teamToCaptainService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], FranchiseStaffService.prototype, "teamService", void 0);
FranchiseStaffService = __decorate([
    (0, inversify_1.injectable)()
], FranchiseStaffService);
exports.FranchiseStaffService = FranchiseStaffService;
