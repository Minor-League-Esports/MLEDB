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
exports.TeamToCaptainResolver = void 0;
const type_graphql_1 = require("type-graphql");
const TeamToCaptain_type_1 = require("./TeamToCaptain.type");
const TeamToCaptain_inputs_1 = require("./TeamToCaptain.inputs");
const types_1 = require("../../../services/types");
const inversify_config_1 = require("../../../services/inversify.config");
const graphql_1 = require("graphql");
let TeamToCaptainResolver = class TeamToCaptainResolver {
    // Return all instances of TeamToCaptain
    async allTeamToCaptains() {
        return this.teamToCaptainService.getAllTeamToCaptains(true);
    }
    // Find a single TeamToCaptain
    async teamToCaptain(id) {
        const ttc = await this.teamToCaptainService.getTeamToCaptainById(id, true);
        if (ttc)
            return ttc;
        else
            throw new graphql_1.GraphQLError("Object does not exist");
    }
    async teamToCaptains(q) {
        return this.teamToCaptainService.getTeamToCaptains(q, true);
    }
    async createTeamToCaptain(data) {
        return this.teamToCaptainService.createTeamToCaptain(data);
    }
    async updateTeamToCaptain(data, id) {
        return this.teamToCaptainService.updateTeamToCaptain(data, id);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamToCaptainService),
    __metadata("design:type", Object)
], TeamToCaptainResolver.prototype, "teamToCaptainService", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [TeamToCaptain_type_1.TeamToCaptain]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], TeamToCaptainResolver.prototype, "allTeamToCaptains", null);
__decorate([
    (0, type_graphql_1.Query)(() => TeamToCaptain_type_1.TeamToCaptain),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], TeamToCaptainResolver.prototype, "teamToCaptain", null);
__decorate([
    (0, type_graphql_1.Query)(() => [TeamToCaptain_type_1.TeamToCaptain]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [TeamToCaptain_inputs_1.TeamToCaptainQuery]),
    __metadata("design:returntype", Promise)
], TeamToCaptainResolver.prototype, "teamToCaptains", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => TeamToCaptain_type_1.TeamToCaptain),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [TeamToCaptain_inputs_1.TeamToCaptainInput]),
    __metadata("design:returntype", Promise)
], TeamToCaptainResolver.prototype, "createTeamToCaptain", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => TeamToCaptain_type_1.TeamToCaptain),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [TeamToCaptain_inputs_1.TeamToCaptainInput, Number]),
    __metadata("design:returntype", Promise)
], TeamToCaptainResolver.prototype, "updateTeamToCaptain", null);
TeamToCaptainResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => TeamToCaptain_type_1.TeamToCaptain)
], TeamToCaptainResolver);
exports.TeamToCaptainResolver = TeamToCaptainResolver;
