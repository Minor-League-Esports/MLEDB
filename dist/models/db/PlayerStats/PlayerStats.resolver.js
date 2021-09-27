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
exports.PlayerStatsResolver = void 0;
const type_graphql_1 = require("type-graphql");
const PlayerStats_type_1 = require("./PlayerStats.type");
const PlayerStats_inputs_1 = require("./PlayerStats.inputs");
const types_1 = require("../../../services/types");
const inversify_config_1 = require("../../../services/inversify.config");
let PlayerStatsResolver = class PlayerStatsResolver {
    // Return all instances of PlayerStats
    async allPlayerStats() {
        return this.playerStatsService.getAllPlayerStats(true);
    }
    async onePlayerStat(id) {
        return this.playerStatsService.getPlayerStatsById(id, true);
    }
    async playerStats(q) {
        return this.playerStatsService.getPlayerStats(q, true);
    }
    async createPlayerStats(data) {
        return this.playerStatsService.createPlayerStats(data);
    }
    async updatePlayerStats(data, id) {
        return this.playerStatsService.updatePlayerStats(data, id);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerStatsService),
    __metadata("design:type", Object)
], PlayerStatsResolver.prototype, "playerStatsService", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [PlayerStats_type_1.PlayerStats]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PlayerStatsResolver.prototype, "allPlayerStats", null);
__decorate([
    (0, type_graphql_1.Query)(() => PlayerStats_type_1.PlayerStats),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], PlayerStatsResolver.prototype, "onePlayerStat", null);
__decorate([
    (0, type_graphql_1.Query)(() => [PlayerStats_type_1.PlayerStats]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerStats_inputs_1.PlayerStatsQuery]),
    __metadata("design:returntype", Promise)
], PlayerStatsResolver.prototype, "playerStats", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => PlayerStats_type_1.PlayerStats),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerStats_inputs_1.PlayerStatsInput]),
    __metadata("design:returntype", Promise)
], PlayerStatsResolver.prototype, "createPlayerStats", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => PlayerStats_type_1.PlayerStats),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerStats_inputs_1.PlayerStatsInput, Number]),
    __metadata("design:returntype", Promise)
], PlayerStatsResolver.prototype, "updatePlayerStats", null);
PlayerStatsResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => PlayerStats_type_1.PlayerStats)
], PlayerStatsResolver);
exports.PlayerStatsResolver = PlayerStatsResolver;
