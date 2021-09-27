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
exports.MatchResolver = void 0;
const type_graphql_1 = require("type-graphql");
const Match_type_1 = require("./Match.type");
const Match_inputs_1 = require("./Match.inputs");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
let MatchResolver = class MatchResolver {
    // Return all instances of Match
    async allMatches() {
        return this.matchService.getAllMatches(true);
    }
    async match(id) {
        return this.matchService.getMatchById(id, true);
    }
    async matches(q) {
        return this.matchService.getMatches(q, true);
    }
    async createMatch(data) {
        return this.matchService.createMatch(data);
    }
    async updateMatch(data, id) {
        return this.matchService.updateMatch(data, id);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.MatchService),
    __metadata("design:type", Object)
], MatchResolver.prototype, "matchService", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [Match_type_1.Match]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], MatchResolver.prototype, "allMatches", null);
__decorate([
    (0, type_graphql_1.Query)(() => Match_type_1.Match),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], MatchResolver.prototype, "match", null);
__decorate([
    (0, type_graphql_1.Query)(() => [Match_type_1.Match]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Match_inputs_1.MatchQuery]),
    __metadata("design:returntype", Promise)
], MatchResolver.prototype, "matches", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Match_type_1.Match),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Match_inputs_1.MatchInput]),
    __metadata("design:returntype", Promise)
], MatchResolver.prototype, "createMatch", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Match_type_1.Match),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Match_inputs_1.MatchInput, Number]),
    __metadata("design:returntype", Promise)
], MatchResolver.prototype, "updateMatch", null);
MatchResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => Match_type_1.Match)
], MatchResolver);
exports.MatchResolver = MatchResolver;
