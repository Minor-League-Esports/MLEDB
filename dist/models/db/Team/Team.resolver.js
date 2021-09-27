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
exports.TeamResolver = void 0;
const type_graphql_1 = require("type-graphql");
const Team_type_1 = require("./Team.type");
const Team_inputs_1 = require("./Team.inputs");
const League_1 = require("../Enums/League");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
let TeamResolver = class TeamResolver {
    async averageSalary(team, league) {
        return this.teamService.getAverageSalaryForTeam(team, league);
    }
    async totalSalary(team, league) {
        return this.teamService.getTotalSalaryForTeam(team, league);
    }
    async players(team, league) {
        return this.teamService.getPlayers(team, league, false);
    }
    async captains(team) {
        return this.teamService.getCaptains(team);
    }
    // Return all instances of Team
    async allTeams() {
        return this.teamService.getAllTeams(true);
    }
    async team(name) {
        return this.teamService.getTeamByName(name, true);
    }
    async teams(q) {
        return this.teamService.getTeams(q, true);
    }
    async createTeam(data) {
        return this.teamService.createTeam(data);
    }
    async updateTeam(data, name) {
        return this.teamService.updateTeam(data, name);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], TeamResolver.prototype, "teamService", void 0);
__decorate([
    (0, type_graphql_1.FieldResolver)(() => Number),
    __param(0, (0, type_graphql_1.Root)()),
    __param(1, (0, type_graphql_1.Arg)("league", { nullable: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Team_type_1.Team, String]),
    __metadata("design:returntype", Promise)
], TeamResolver.prototype, "averageSalary", null);
__decorate([
    (0, type_graphql_1.FieldResolver)(),
    __param(0, (0, type_graphql_1.Root)()),
    __param(1, (0, type_graphql_1.Arg)("league", { nullable: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Team_type_1.Team, String]),
    __metadata("design:returntype", Promise)
], TeamResolver.prototype, "totalSalary", null);
__decorate([
    (0, type_graphql_1.FieldResolver)(),
    __param(0, (0, type_graphql_1.Root)()),
    __param(1, (0, type_graphql_1.Arg)("league", { nullable: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Team_type_1.Team, String]),
    __metadata("design:returntype", Promise)
], TeamResolver.prototype, "players", null);
__decorate([
    (0, type_graphql_1.FieldResolver)(),
    __param(0, (0, type_graphql_1.Root)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Team_type_1.Team]),
    __metadata("design:returntype", Promise)
], TeamResolver.prototype, "captains", null);
__decorate([
    (0, type_graphql_1.Query)(() => [Team_type_1.Team]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], TeamResolver.prototype, "allTeams", null);
__decorate([
    (0, type_graphql_1.Query)(() => Team_type_1.Team),
    __param(0, (0, type_graphql_1.Arg)("name")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], TeamResolver.prototype, "team", null);
__decorate([
    (0, type_graphql_1.Query)(() => [Team_type_1.Team]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Team_inputs_1.TeamQuery]),
    __metadata("design:returntype", Promise)
], TeamResolver.prototype, "teams", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Team_type_1.Team),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Team_inputs_1.TeamInput]),
    __metadata("design:returntype", Promise)
], TeamResolver.prototype, "createTeam", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Team_type_1.Team),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("name")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Team_inputs_1.TeamInput, String]),
    __metadata("design:returntype", Promise)
], TeamResolver.prototype, "updateTeam", null);
TeamResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => Team_type_1.Team)
], TeamResolver);
exports.TeamResolver = TeamResolver;
