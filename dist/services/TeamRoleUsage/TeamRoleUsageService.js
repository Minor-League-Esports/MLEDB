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
exports.TeamRoleUsageService = void 0;
const inversify_1 = require("inversify");
const TeamRoleUsage_type_1 = require("../../models/db/TeamRoleUsage/TeamRoleUsage.type");
const core_1 = require("@mikro-orm/core");
const types_1 = require("../types");
let TeamRoleUsageService = class TeamRoleUsageService {
    async getAllTeamRoleUsages(populate = false) {
        return this.orm.em.find(TeamRoleUsage_type_1.TeamRoleUsage, {}, { populate });
    }
    async getTeamRoleUsageById(id, populate = false) {
        return this.orm.em.findOneOrFail(TeamRoleUsage_type_1.TeamRoleUsage, { id: id }, { populate });
    }
    async getTeamRoleUsages(query, populate = false) {
        return this.orm.em.find(TeamRoleUsage_type_1.TeamRoleUsage, query, { populate });
    }
    async createTeamRoleUsage(input) {
        const teamRoleUsage = new TeamRoleUsage_type_1.TeamRoleUsage(input);
        await this.orm.em.persistAndFlush([teamRoleUsage]);
        return teamRoleUsage;
    }
    async updateTeamRoleUsage(input, id) {
        let teamRoleUsage = await this.orm.em.findOneOrFail(TeamRoleUsage_type_1.TeamRoleUsage, { id });
        teamRoleUsage = Object.assign(teamRoleUsage, input);
        await this.orm.em.persistAndFlush([teamRoleUsage]);
        return teamRoleUsage;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], TeamRoleUsageService.prototype, "orm", void 0);
TeamRoleUsageService = __decorate([
    (0, inversify_1.injectable)()
], TeamRoleUsageService);
exports.TeamRoleUsageService = TeamRoleUsageService;
