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
exports.EloDataResolver = void 0;
const type_graphql_1 = require("type-graphql");
const EloData_type_1 = require("./EloData.type");
const EloData_inputs_1 = require("./EloData.inputs");
const types_1 = require("../../../services/types");
const inversify_config_1 = require("../../../services/inversify.config");
const core_1 = require("@mikro-orm/core");
const League_1 = require("../Enums/League");
const EloUpdate_Queue_1 = require("../../../jobs/EloUpdate/EloUpdate.Queue");
const helpers_1 = require("../../../jobs/helpers");
const Queues_1 = require("../../../jobs/Queues");
let EloDataResolver = class EloDataResolver {
    // Return all instances of EloData
    async allEloData() {
        return await this.orm.em.find(EloData_type_1.EloData, {}, { populate: true });
    }
    async eloNode(id) {
        return await this.orm.em.findOneOrFail(EloData_type_1.EloData, { id }, { populate: true });
    }
    async eloNodes(q) {
        return await this.orm.em.find(EloData_type_1.EloData, Object.assign(q), { populate: true });
    }
    async initializePlayer(playerId, initialElo) {
        return this.eloService.initializePlayer(playerId, initialElo);
    }
    async getSalaryForEloAndLeague(league, elo) {
        return this.eloService.getSalaryByEloAndLeague(elo, league);
    }
    async evalElo(replayId) {
        const playerElos = await this.eloService.calculatePlayerElos(replayId);
        await this.orm.em.persistAndFlush([...playerElos.values()]);
        return true;
    }
    async evalElos(replayIds) {
        let i = 0;
        for (const id of replayIds) {
            console.log(`Processing replay ${id} (${i++})`);
            const playerElos = await this.eloService.calculatePlayerElos(id);
            await this.orm.em.persistAndFlush([...playerElos.values()]);
            console.log("Next...");
        }
        return true;
    }
    async evalEligibility(scrimIds) {
        scrimIds.forEach(id => {
            Queues_1.EligibilityQueue.queue.add(id.toString(), { dbScrimId: id, removeOnComplete: false });
        });
        return true;
    }
    async runRankouts(rankdowns) {
        await EloUpdate_Queue_1.EloUpdateQueue.queue.add(helpers_1.Jobs.ELO_UPDATE, { rankdowns });
        return true;
    }
    async getRankoutData() {
        const x = await this.eloDbService.getEffectiveEloAndPlayerIdForPlayersWithEloInPeriod();
        return x;
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], EloDataResolver.prototype, "orm", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloService),
    __metadata("design:type", Object)
], EloDataResolver.prototype, "eloService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloDbService),
    __metadata("design:type", Object)
], EloDataResolver.prototype, "eloDbService", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [EloData_type_1.EloData]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], EloDataResolver.prototype, "allEloData", null);
__decorate([
    (0, type_graphql_1.Query)(() => EloData_type_1.EloData),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], EloDataResolver.prototype, "eloNode", null);
__decorate([
    (0, type_graphql_1.Query)(() => [EloData_type_1.EloData]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [EloData_inputs_1.EloDataQuery]),
    __metadata("design:returntype", Promise)
], EloDataResolver.prototype, "eloNodes", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => EloData_type_1.EloData),
    __param(0, (0, type_graphql_1.Arg)("playerId")),
    __param(1, (0, type_graphql_1.Arg)("initialElo")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Number]),
    __metadata("design:returntype", Promise)
], EloDataResolver.prototype, "initializePlayer", null);
__decorate([
    (0, type_graphql_1.Query)(() => Number),
    __param(0, (0, type_graphql_1.Arg)("league")),
    __param(1, (0, type_graphql_1.Arg)("elo")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Number]),
    __metadata("design:returntype", Promise)
], EloDataResolver.prototype, "getSalaryForEloAndLeague", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Boolean),
    __param(0, (0, type_graphql_1.Arg)("replayId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], EloDataResolver.prototype, "evalElo", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Boolean),
    __param(0, (0, type_graphql_1.Arg)("replayIds", () => [Number])),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Array]),
    __metadata("design:returntype", Promise)
], EloDataResolver.prototype, "evalElos", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Boolean),
    __param(0, (0, type_graphql_1.Arg)("scrimIds", () => [Number])),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Array]),
    __metadata("design:returntype", Promise)
], EloDataResolver.prototype, "evalEligibility", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Boolean),
    __param(0, (0, type_graphql_1.Arg)("doRankdowns", { defaultValue: true, nullable: true })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Boolean]),
    __metadata("design:returntype", Promise)
], EloDataResolver.prototype, "runRankouts", null);
__decorate([
    (0, type_graphql_1.Query)(() => [[String, String]]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], EloDataResolver.prototype, "getRankoutData", null);
EloDataResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => EloData_type_1.EloData)
], EloDataResolver);
exports.EloDataResolver = EloDataResolver;
