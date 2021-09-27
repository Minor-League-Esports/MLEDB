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
exports.MatchService = void 0;
const inversify_1 = require("inversify");
const Match_type_1 = require("../../models/db/Match/Match.type");
const core_1 = require("@mikro-orm/core");
const types_1 = require("../types");
let MatchService = class MatchService {
    async getAllMatches(populate = false) {
        return this.orm.em.find(Match_type_1.Match, {}, { populate });
    }
    async getMatchById(id, populate = false) {
        return this.orm.em.findOneOrFail(Match_type_1.Match, { id }, { populate });
    }
    async getMatches(query, populate = false) {
        return this.orm.em.find(Match_type_1.Match, query, { populate });
    }
    async createMatch(data) {
        const match = new Match_type_1.Match(data);
        await this.orm.em.persistAndFlush([match]);
        return match;
    }
    async updateMatch(data, id) {
        let match = await this.orm.em.findOneOrFail(Match_type_1.Match, { id });
        match = Object.assign(match, data);
        await this.orm.em.persistAndFlush([match]);
        return match;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], MatchService.prototype, "orm", void 0);
MatchService = __decorate([
    (0, inversify_1.injectable)()
], MatchService);
exports.MatchService = MatchService;
