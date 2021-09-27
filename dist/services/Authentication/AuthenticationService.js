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
exports.AuthenticationService = void 0;
const inversify_1 = require("inversify");
const AuthenticationTier_1 = require("../../models/db/Enums/AuthenticationTier");
const types_1 = require("../types");
const OrgTeam_1 = require("../../models/db/Enums/OrgTeam");
const discord_1 = require("@typeit/discord");
const core_1 = require("@mikro-orm/core");
let AuthenticationService = class AuthenticationService {
    async getPermissionLevelByDiscordId(id) {
        const player = await this.playerService.getPlayerByDiscordId(id, ["team"]);
        return this.getPermissionLevelByPlayer(player);
    }
    async getPermissionLevelByPlayer(player) {
        var _a, _b, _c, _d;
        const orgTeams = await this.playerService.getOrgTeams(player);
        if (orgTeams.includes(OrgTeam_1.OrgTeam.MLEDB_ADMIN)) {
            return AuthenticationTier_1.AuthenticationTier.ADMIN;
        }
        else if (orgTeams.includes(OrgTeam_1.OrgTeam.COUNCIL)) {
            return AuthenticationTier_1.AuthenticationTier.COUNCIL;
        }
        else if (orgTeams.includes(OrgTeam_1.OrgTeam.LEAGUE_OPERATIONS)) {
            return AuthenticationTier_1.AuthenticationTier.LO;
        }
        if (((_a = player.team.franchiseManager) === null || _a === void 0 ? void 0 : _a.id) === player.id) {
            return AuthenticationTier_1.AuthenticationTier.FRANCHISE_MANAGER;
        }
        // Compare ids to prevent reference errors
        if (((_b = player.team.doublesAssistantGeneralManager) === null || _b === void 0 ? void 0 : _b.id) === player.id
            || ((_c = player.team.generalManager) === null || _c === void 0 ? void 0 : _c.id) === player.id
            || ((_d = player.team.standardAssistantGeneralManager) === null || _d === void 0 ? void 0 : _d.id) === player.id) {
            return AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF;
        }
        const teamCaptains = await this.teamService.getCaptains(player.team);
        // Compare ids to prevent reference errors
        if (teamCaptains.map(c => c.id).includes(player.id)) {
            return AuthenticationTier_1.AuthenticationTier.CAPTAIN;
        }
        if (player.team.name !== "Community") {
            return AuthenticationTier_1.AuthenticationTier.PLAYER;
        }
        return AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER;
    }
    async getPermissionLevelByMLEID(mleid) {
        const player = await this.playerService.getPlayerByMLEID(mleid, false);
        return this.getPermissionLevelByPlayer(player);
    }
    async getPermissionLevelForDiscordUser(user) {
        // Note that the order of this function is *very* important
        // Things that are checked first take priority over things that are checked later.
        const player = await this.playerService.getPlayerByDiscordId(user.id, false);
        return this.getPermissionLevelByPlayer(player);
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], AuthenticationService.prototype, "playerService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], AuthenticationService.prototype, "teamService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], AuthenticationService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], AuthenticationService.prototype, "client", void 0);
AuthenticationService = __decorate([
    (0, inversify_1.injectable)()
], AuthenticationService);
exports.AuthenticationService = AuthenticationService;
