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
exports.ConfigService = void 0;
const core_1 = require("@mikro-orm/core");
const inversify_1 = require("inversify");
const Config_type_1 = require("../../models/db/Config/Config.type");
const types_1 = require("../types");
let ConfigService = class ConfigService {
    async getConfigByKey(key) {
        const found = (await this.getConfig({ key }));
        if (!found || !found.length)
            return null;
        return found[0];
    }
    async setConfig(key, value) {
        const found = (await this.getConfig({ key }));
        if (!found || !found.length)
            this.createConfig({ key, value });
        else
            this.updateConfig({ key, value }, found[0].id);
    }
    async getAllConfig(populate = false) {
        return this.orm.em.find(Config_type_1.Config, {}, { populate });
    }
    async getConfigById(id, populate = false) {
        return this.orm.em.findOneOrFail(Config_type_1.Config, { id }, { populate });
    }
    async getConfig(query, populate = false) {
        return this.orm.em.find(Config_type_1.Config, query, { populate });
    }
    async createConfig(data) {
        const playerStats = new Config_type_1.Config(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
    async updateConfig(data, id) {
        let playerStats = await this.orm.em.findOneOrFail(Config_type_1.Config, { id });
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
    async deleteConfig(id) {
        const config = await this.getConfigById(id);
        if (config)
            await this.orm.em.removeAndFlush(config);
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], ConfigService.prototype, "orm", void 0);
ConfigService = __decorate([
    (0, inversify_1.injectable)()
], ConfigService);
exports.ConfigService = ConfigService;
