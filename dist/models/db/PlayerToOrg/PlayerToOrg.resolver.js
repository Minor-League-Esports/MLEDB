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
exports.PlayerToOrgResolver = void 0;
const type_graphql_1 = require("type-graphql");
const PlayerToOrg_type_1 = require("./PlayerToOrg.type");
const PlayerToOrg_inputs_1 = require("./PlayerToOrg.inputs");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const core_1 = require("@mikro-orm/core");
let PlayerToOrgResolver = class PlayerToOrgResolver {
    // Return all instances of PlayerToOrg
    async allPlayerToOrgs() {
        return await this.orm.em.find(PlayerToOrg_type_1.PlayerToOrg, {}, { populate: true });
    }
    async playerToOrg(id) {
        return await this.orm.em.findOneOrFail(PlayerToOrg_type_1.PlayerToOrg, { id }, { populate: true });
    }
    async playerToOrgs(q) {
        return await this.orm.em.find(PlayerToOrg_type_1.PlayerToOrg, Object.assign(q), { populate: true });
    }
    async createPlayerToOrg(data) {
        const playerToOrg = new PlayerToOrg_type_1.PlayerToOrg(data);
        await this.orm.em.persistAndFlush([playerToOrg]);
        return playerToOrg;
    }
    async updatePlayerToOrg(data, id) {
        let playerToOrg = await this.orm.em.findOneOrFail(PlayerToOrg_type_1.PlayerToOrg, { id });
        playerToOrg = Object.assign(playerToOrg, data);
        await this.orm.em.persistAndFlush([playerToOrg]);
        return playerToOrg;
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], PlayerToOrgResolver.prototype, "orm", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [PlayerToOrg_type_1.PlayerToOrg]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PlayerToOrgResolver.prototype, "allPlayerToOrgs", null);
__decorate([
    (0, type_graphql_1.Query)(() => PlayerToOrg_type_1.PlayerToOrg),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], PlayerToOrgResolver.prototype, "playerToOrg", null);
__decorate([
    (0, type_graphql_1.Query)(() => [PlayerToOrg_type_1.PlayerToOrg]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerToOrg_inputs_1.PlayerToOrgQuery]),
    __metadata("design:returntype", Promise)
], PlayerToOrgResolver.prototype, "playerToOrgs", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => PlayerToOrg_type_1.PlayerToOrg),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerToOrg_inputs_1.PlayerToOrgInput]),
    __metadata("design:returntype", Promise)
], PlayerToOrgResolver.prototype, "createPlayerToOrg", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => PlayerToOrg_type_1.PlayerToOrg),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerToOrg_inputs_1.PlayerToOrgInput, Number]),
    __metadata("design:returntype", Promise)
], PlayerToOrgResolver.prototype, "updatePlayerToOrg", null);
PlayerToOrgResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => PlayerToOrg_type_1.PlayerToOrg)
], PlayerToOrgResolver);
exports.PlayerToOrgResolver = PlayerToOrgResolver;
