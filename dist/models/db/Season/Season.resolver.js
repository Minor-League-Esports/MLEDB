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
exports.SeasonResolver = void 0;
const type_graphql_1 = require("type-graphql");
const Season_type_1 = require("./Season.type");
const Season_inputs_1 = require("./Season.inputs");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
let SeasonResolver = class SeasonResolver {
    // Return all instances of Season
    async allSeasons() {
        return this.seasonService.getAllSeason(true);
    }
    async season(seasonNumber) {
        return this.seasonService.getSeasonByNumber(seasonNumber, true);
    }
    async seasons(q) {
        return this.seasonService.getSeasons(q, true);
    }
    async getCurrentSeason() {
        return this.seasonService.getCurrentSeason();
    }
    async isCurrentSeasonRosterLocked() {
        return this.rosterLockService.isRosterLocked();
    }
    async createSeason(data) {
        return this.seasonService.createSeason(data);
    }
    async updateSeason(data, seasonNumber) {
        return this.seasonService.updateSeason(data, seasonNumber);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SeasonService),
    __metadata("design:type", Object)
], SeasonResolver.prototype, "seasonService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.RosterLockService),
    __metadata("design:type", Object)
], SeasonResolver.prototype, "rosterLockService", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [Season_type_1.Season]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SeasonResolver.prototype, "allSeasons", null);
__decorate([
    (0, type_graphql_1.Query)(() => Season_type_1.Season),
    __param(0, (0, type_graphql_1.Arg)("seasonNumber")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], SeasonResolver.prototype, "season", null);
__decorate([
    (0, type_graphql_1.Query)(() => [Season_type_1.Season]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Season_inputs_1.SeasonQuery]),
    __metadata("design:returntype", Promise)
], SeasonResolver.prototype, "seasons", null);
__decorate([
    (0, type_graphql_1.Query)(() => Season_type_1.Season, { nullable: true }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SeasonResolver.prototype, "getCurrentSeason", null);
__decorate([
    (0, type_graphql_1.Query)(() => Boolean),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SeasonResolver.prototype, "isCurrentSeasonRosterLocked", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Season_type_1.Season),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Season_inputs_1.SeasonInput]),
    __metadata("design:returntype", Promise)
], SeasonResolver.prototype, "createSeason", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Season_type_1.Season),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("seasonNumber")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Season_inputs_1.SeasonInput, Number]),
    __metadata("design:returntype", Promise)
], SeasonResolver.prototype, "updateSeason", null);
SeasonResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => Season_type_1.Season)
], SeasonResolver);
exports.SeasonResolver = SeasonResolver;
