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
exports.TeamCoreStatsResolver = void 0;
const type_graphql_1 = require("type-graphql");
const TeamCoreStats_type_1 = require("./TeamCoreStats.type");
const TeamCoreStats_inputs_1 = require("./TeamCoreStats.inputs");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
let TeamCoreStatsResolver = class TeamCoreStatsResolver {
    // Return all instances of TeamCoreStats
    async allTeamCoreStats() {
        return this.teamCoreStatsService.getAllTeamCoreStats(true);
    }
    async oneTeamCoreStats(id) {
        return this.teamCoreStatsService.getTeamCoreStatsByNumber(id, true);
    }
    async teamCoreStats(q) {
        return this.teamCoreStatsService.getTeamCoreStats(q, true);
    }
    async createTeamCoreStats(data) {
        return this.teamCoreStatsService.createTeamCoreStats(data);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamCoreStatsService),
    __metadata("design:type", Object)
], TeamCoreStatsResolver.prototype, "teamCoreStatsService", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [TeamCoreStats_type_1.TeamCoreStats]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], TeamCoreStatsResolver.prototype, "allTeamCoreStats", null);
__decorate([
    (0, type_graphql_1.Query)(() => TeamCoreStats_type_1.TeamCoreStats),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], TeamCoreStatsResolver.prototype, "oneTeamCoreStats", null);
__decorate([
    (0, type_graphql_1.Query)(() => [TeamCoreStats_type_1.TeamCoreStats]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [TeamCoreStats_inputs_1.TeamCoreStatsQuery]),
    __metadata("design:returntype", Promise)
], TeamCoreStatsResolver.prototype, "teamCoreStats", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => TeamCoreStats_type_1.TeamCoreStats),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [TeamCoreStats_inputs_1.TeamCoreStatsInput]),
    __metadata("design:returntype", Promise)
], TeamCoreStatsResolver.prototype, "createTeamCoreStats", null);
TeamCoreStatsResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => TeamCoreStats_type_1.TeamCoreStats)
], TeamCoreStatsResolver);
exports.TeamCoreStatsResolver = TeamCoreStatsResolver;
