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
exports.PlayerStatsService = void 0;
const inversify_1 = require("inversify");
const PlayerStats_type_1 = require("../../models/db/PlayerStats/PlayerStats.type");
const types_1 = require("../types");
const core_1 = require("@mikro-orm/core");
let PlayerStatsService = class PlayerStatsService {
    async getAllPlayerStats(populate = false) {
        return this.orm.em.find(PlayerStats_type_1.PlayerStats, {}, { populate });
    }
    async getPlayerStatsById(id, populate = false) {
        return this.orm.em.findOneOrFail(PlayerStats_type_1.PlayerStats, { id }, { populate });
    }
    async getPlayerStats(query, populate = false) {
        return this.orm.em.find(PlayerStats_type_1.PlayerStats, query, { populate });
    }
    async createPlayerStats(data) {
        const playerStats = new PlayerStats_type_1.PlayerStats(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
    async updatePlayerStats(data, id) {
        let playerStats = await this.orm.em.findOneOrFail(PlayerStats_type_1.PlayerStats, { id });
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], PlayerStatsService.prototype, "orm", void 0);
PlayerStatsService = __decorate([
    (0, inversify_1.injectable)()
], PlayerStatsService);
exports.PlayerStatsService = PlayerStatsService;
