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
exports.ScrimService = void 0;
const inversify_1 = require("inversify");
const Scrim_type_1 = require("../../models/db/Scrim/Scrim.type");
const types_1 = require("../types");
const core_1 = require("@mikro-orm/core");
let ScrimService = class ScrimService {
    async getAllScrim(populate = false) {
        return this.orm.em.find(Scrim_type_1.Scrim, {}, { populate });
    }
    async getScrimById(id, populate = false) {
        return this.orm.em.findOneOrFail(Scrim_type_1.Scrim, { id }, { populate });
    }
    async getScrim(query, populate = false) {
        return this.orm.em.find(Scrim_type_1.Scrim, query, { populate });
    }
    async createScrim(data) {
        const scrim = new Scrim_type_1.Scrim(data);
        await this.orm.em.persistAndFlush([scrim]);
        return scrim;
    }
    async updateScrim(data, id) {
        let scrim = await this.orm.em.findOneOrFail(Scrim_type_1.Scrim, { id });
        scrim = Object.assign(scrim, data);
        await this.orm.em.persistAndFlush([scrim]);
        return scrim;
    }
    async getPlayersFromScrim(id) {
        const scrim = await this.getScrimById(id, true);
        const players = [];
        for (const replay of scrim.series.replays) {
            for (const pcs of replay.playerCoreStats) {
                if (!players.find(e => e.id === pcs.player.id)) {
                    players.push(pcs.player);
                }
            }
        }
        return players;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], ScrimService.prototype, "orm", void 0);
ScrimService = __decorate([
    (0, inversify_1.injectable)()
], ScrimService);
exports.ScrimService = ScrimService;
