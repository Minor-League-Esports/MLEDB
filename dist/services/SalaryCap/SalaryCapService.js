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
exports.SalaryCapService = void 0;
const inversify_1 = require("inversify");
const SalaryCap_type_1 = require("../../models/db/SalaryCap/SalaryCap.type");
const types_1 = require("../types");
const core_1 = require("@mikro-orm/core");
const Role_1 = require("../../models/db/Enums/Role");
let SalaryCapService = class SalaryCapService {
    constructor() {
        this.playersCountedForCap = 5;
    }
    async getAllSalaryCaps(populate = false) {
        return this.orm.em.find(SalaryCap_type_1.SalaryCap, {}, { populate });
    }
    async getSalaryCapById(id, populate = false) {
        return this.orm.em.findOneOrFail(SalaryCap_type_1.SalaryCap, { id }, { populate });
    }
    async getSalaryCaps(query, populate = false) {
        return this.orm.em.find(SalaryCap_type_1.SalaryCap, query, { populate });
    }
    async createSalaryCap(data) {
        const salaryCap = new SalaryCap_type_1.SalaryCap(data);
        await this.orm.em.persistAndFlush([salaryCap]);
        return salaryCap;
    }
    async updateSalaryCap(data, id) {
        let salaryCap = await this.orm.em.findOneOrFail(SalaryCap_type_1.SalaryCap, { id });
        salaryCap = Object.assign(salaryCap, data);
        await this.orm.em.persistAndFlush([salaryCap]);
        return salaryCap;
    }
    async getSalaryCapByLeague(league) {
        return (await this.orm.em.findOneOrFail(SalaryCap_type_1.SalaryCap, { league })).maxSalary;
    }
    async getCapHitPlayers(team, league) {
        const leaguePlayers = team.players.getItems()
            .filter(p => p.league === league && p.role !== Role_1.Role.NONE);
        const results = leaguePlayers
            .sort((a, b) => b.salary - a.salary)
            .slice(0, this.playersCountedForCap);
        return results;
    }
    async getCapHit(team, league) {
        return (await this.getCapHitPlayers(team, league)).reduce((v, p) => v + p.salary, 0);
    }
    async getNewCapHit(team, player) {
        return [player, ...(await this.getCapHitPlayers(team, player.league))]
            .sort((a, b) => b.salary - a.salary)
            .slice(0, this.playersCountedForCap)
            .reduce((v, p) => v + p.salary, 0);
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], SalaryCapService.prototype, "orm", void 0);
SalaryCapService = __decorate([
    (0, inversify_1.injectable)()
], SalaryCapService);
exports.SalaryCapService = SalaryCapService;
