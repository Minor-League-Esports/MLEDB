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
exports.PlayerStatsCoreResolver = void 0;
const type_graphql_1 = require("type-graphql");
const PlayerStatsCore_type_1 = require("./PlayerStatsCore.type");
const PlayerStatsCore_inputs_1 = require("./PlayerStatsCore.inputs");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
let PlayerStatsCoreResolver = class PlayerStatsCoreResolver {
    // Return all instances of PlayerStatsCore
    // TODO: Maybe nuke this
    async allPlayerStatsCores() {
        return this.playerStatsCoreService.getAllPlayerStatsCore(true);
    }
    async playerStatsCore(id) {
        return this.playerStatsCoreService.getPlayerStatsCoreById(id);
    }
    async playerStatsCores(q) {
        return this.playerStatsCoreService.getPlayerStatsCore(q, true);
    }
    async createPlayerStatsCore(data) {
        return this.playerStatsCoreService.createPlayerStatsCore(data);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerStatsCoreService),
    __metadata("design:type", Object)
], PlayerStatsCoreResolver.prototype, "playerStatsCoreService", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [PlayerStatsCore_type_1.PlayerStatsCore]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PlayerStatsCoreResolver.prototype, "allPlayerStatsCores", null);
__decorate([
    (0, type_graphql_1.Query)(() => PlayerStatsCore_type_1.PlayerStatsCore),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], PlayerStatsCoreResolver.prototype, "playerStatsCore", null);
__decorate([
    (0, type_graphql_1.Query)(() => [PlayerStatsCore_type_1.PlayerStatsCore]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerStatsCore_inputs_1.PlayerStatsCoreQuery]),
    __metadata("design:returntype", Promise)
], PlayerStatsCoreResolver.prototype, "playerStatsCores", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => PlayerStatsCore_type_1.PlayerStatsCore),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerStatsCore_inputs_1.PlayerStatsCoreInput]),
    __metadata("design:returntype", Promise)
], PlayerStatsCoreResolver.prototype, "createPlayerStatsCore", null);
PlayerStatsCoreResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => PlayerStatsCore_type_1.PlayerStatsCore)
], PlayerStatsCoreResolver);
exports.PlayerStatsCoreResolver = PlayerStatsCoreResolver;
