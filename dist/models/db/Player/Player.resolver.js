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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlayerResolver = exports.PlayerCoreResolver = void 0;
const type_graphql_1 = require("type-graphql");
const Player_type_1 = require("./Player.type");
const Player_inputs_1 = require("./Player.inputs");
const Platform_1 = require("../Enums/Platform");
const types_1 = require("../../../services/types");
const inversify_config_1 = require("../../../services/inversify.config");
const AuthenticationTier_1 = require("../Enums/AuthenticationTier");
let PlayerCoreResolver = class PlayerCoreResolver {
    elo() {
        return Math.random() * 100;
    }
    preferredPlatform(player) {
        return this.playerService.getPreferredPlatform(player);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], PlayerCoreResolver.prototype, "playerService", void 0);
__decorate([
    (0, type_graphql_1.FieldResolver)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Number)
], PlayerCoreResolver.prototype, "elo", null);
__decorate([
    (0, type_graphql_1.FieldResolver)(),
    __param(0, (0, type_graphql_1.Root)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], PlayerCoreResolver.prototype, "preferredPlatform", null);
PlayerCoreResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => Player_type_1.PlayerCore)
], PlayerCoreResolver);
exports.PlayerCoreResolver = PlayerCoreResolver;
let PlayerResolver = class PlayerResolver extends PlayerCoreResolver {
    async accounts(player, platform) {
        return this.playerService.getPlayerAccountsByPlatform(player, platform);
    }
    orgTeams(player) {
        return this.playerService.getOrgTeams(player);
    }
    // Return all instances of Player
    async allPlayers() {
        return this.playerService.getAllPlayers();
    }
    async player(id) {
        return this.playerService.getPlayerById(id, true);
    }
    async players(q) {
        return this.playerService.getPlayers(q, true);
    }
    async authTier(did) {
        return this.authService.getPermissionLevelByDiscordId(did);
    }
    async createPlayer(data) {
        return this.playerService.createPlayer(data);
    }
    async updatePlayer(data, id, pubSub) {
        return await this.playerService.updatePlayer(data, id, pubSub);
    }
    salaryChanges(player, id) {
        return this.playerService.getPlayerById(id);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.AuthenticationService),
    __metadata("design:type", Object)
], PlayerResolver.prototype, "authService", void 0);
__decorate([
    (0, type_graphql_1.FieldResolver)(),
    __param(0, (0, type_graphql_1.Root)()),
    __param(1, (0, type_graphql_1.Arg)("platform", { nullable: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Player_type_1.Player, String]),
    __metadata("design:returntype", Promise)
], PlayerResolver.prototype, "accounts", null);
__decorate([
    (0, type_graphql_1.FieldResolver)(),
    __param(0, (0, type_graphql_1.Root)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Player_type_1.Player]),
    __metadata("design:returntype", Promise)
], PlayerResolver.prototype, "orgTeams", null);
__decorate([
    (0, type_graphql_1.Query)(() => [Player_type_1.Player]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PlayerResolver.prototype, "allPlayers", null);
__decorate([
    (0, type_graphql_1.Query)(() => Player_type_1.Player),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], PlayerResolver.prototype, "player", null);
__decorate([
    (0, type_graphql_1.Query)(() => [Player_type_1.Player]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Player_inputs_1.PlayerQuery]),
    __metadata("design:returntype", Promise)
], PlayerResolver.prototype, "players", null);
__decorate([
    (0, type_graphql_1.Query)(() => AuthenticationTier_1.AuthenticationTier),
    __param(0, (0, type_graphql_1.Arg)("discordId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], PlayerResolver.prototype, "authTier", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Player_type_1.Player),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Player_inputs_1.PlayerInput]),
    __metadata("design:returntype", Promise)
], PlayerResolver.prototype, "createPlayer", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Player_type_1.Player),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("id")),
    __param(2, (0, type_graphql_1.PubSub)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Player_inputs_1.PlayerInput, Number, type_graphql_1.PubSubEngine]),
    __metadata("design:returntype", Promise)
], PlayerResolver.prototype, "updatePlayer", null);
__decorate([
    (0, type_graphql_1.Subscription)(() => Player_type_1.Player, { topics: "SALARY" }),
    __param(0, (0, type_graphql_1.Root)()),
    __param(1, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Player_type_1.Player, Number]),
    __metadata("design:returntype", Promise)
], PlayerResolver.prototype, "salaryChanges", null);
PlayerResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => Player_type_1.Player)
], PlayerResolver);
exports.PlayerResolver = PlayerResolver;
