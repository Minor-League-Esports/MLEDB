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
exports.TeamToCaptainService = void 0;
const inversify_1 = require("inversify");
const TeamToCaptain_type_1 = require("../../models/db/TeamToCaptain/TeamToCaptain.type");
const types_1 = require("../types");
const core_1 = require("@mikro-orm/core");
let TeamToCaptainService = class TeamToCaptainService {
    async getAllTeamToCaptains(populate = false) {
        return this.orm.em.find(TeamToCaptain_type_1.TeamToCaptain, {}, { populate });
    }
    async getTeamToCaptainById(id, populate = false) {
        return this.orm.em.findOneOrFail(TeamToCaptain_type_1.TeamToCaptain, { id }, { populate });
    }
    async getTeamToCaptainByTeamNameAndLeague(teamName, league, populate = false) {
        return this.orm.em.findOne(TeamToCaptain_type_1.TeamToCaptain, { team: teamName, league }, { populate });
    }
    async getTeamToCaptains(query, populate = false) {
        return this.orm.em.find(TeamToCaptain_type_1.TeamToCaptain, query, { populate });
    }
    async createTeamToCaptain(data) {
        const teamToCaptain = this.orm.em.create(TeamToCaptain_type_1.TeamToCaptain, data);
        await this.orm.em.persistAndFlush([teamToCaptain]);
        return teamToCaptain;
    }
    async deleteTeamToCaptain(id) {
        const ttc = await this.getTeamToCaptainById(id);
        if (ttc) {
            await this.orm.em.removeAndFlush(ttc);
        }
        return ttc;
    }
    async updateTeamToCaptain(data, id) {
        let teamToCaptain = await this.orm.em.findOneOrFail(TeamToCaptain_type_1.TeamToCaptain, { id });
        teamToCaptain = Object.assign(teamToCaptain, data);
        await this.orm.em.persistAndFlush([teamToCaptain]);
        return teamToCaptain;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], TeamToCaptainService.prototype, "orm", void 0);
TeamToCaptainService = __decorate([
    (0, inversify_1.injectable)()
], TeamToCaptainService);
exports.TeamToCaptainService = TeamToCaptainService;
