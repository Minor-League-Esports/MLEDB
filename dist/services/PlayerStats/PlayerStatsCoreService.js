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
exports.PlayerStatsCoreService = void 0;
const inversify_1 = require("inversify");
const PlayerStatsCore_type_1 = require("../../models/db/PlayerStatsCore/PlayerStatsCore.type");
const types_1 = require("../types");
const core_1 = require("@mikro-orm/core");
let PlayerStatsCoreService = class PlayerStatsCoreService {
    getMVPR(stats) {
        return stats.goals + (stats.assists * 0.75) + (stats.saves * 0.6) + (stats.shots / 3);
    }
    async getAllPlayerStatsCore(populate = false) {
        return this.orm.em.find(PlayerStatsCore_type_1.PlayerStatsCore, {}, { populate });
    }
    async getPlayerStatsCoreById(id, populate = false) {
        return this.orm.em.findOneOrFail(PlayerStatsCore_type_1.PlayerStatsCore, { id }, { populate });
    }
    async getPlayerStatsCore(query, populate = false) {
        return this.orm.em.find(PlayerStatsCore_type_1.PlayerStatsCore, query, { populate });
    }
    async createPlayerStatsCore(data) {
        const playerStats = new PlayerStatsCore_type_1.PlayerStatsCore(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
    async updatePlayerStatsCore(data, id) {
        let playerStats = await this.orm.em.findOneOrFail(PlayerStatsCore_type_1.PlayerStatsCore, { id });
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], PlayerStatsCoreService.prototype, "orm", void 0);
PlayerStatsCoreService = __decorate([
    (0, inversify_1.injectable)()
], PlayerStatsCoreService);
exports.PlayerStatsCoreService = PlayerStatsCoreService;
