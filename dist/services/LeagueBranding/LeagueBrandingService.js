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
exports.LeagueBrandingService = void 0;
const core_1 = require("@mikro-orm/core");
const inversify_1 = require("inversify");
const LeagueBranding_type_1 = require("../../models/db/LeagueBranding/LeagueBranding.type");
const types_1 = require("../types");
let LeagueBrandingService = class LeagueBrandingService {
    async getAllLeagueBranding(populate = false) {
        return this.orm.em.find(LeagueBranding_type_1.LeagueBranding, {}, { populate });
    }
    async getLeagueBrandingById(id, populate = false) {
        return this.orm.em.findOneOrFail(LeagueBranding_type_1.LeagueBranding, { id }, { populate });
    }
    async getLeagueBranding(query, populate = false) {
        return this.orm.em.find(LeagueBranding_type_1.LeagueBranding, query, { populate });
    }
    async createLeagueBranding(data) {
        const playerStats = new LeagueBranding_type_1.LeagueBranding(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
    async updateLeagueBranding(data, id) {
        let playerStats = await this.orm.em.findOneOrFail(LeagueBranding_type_1.LeagueBranding, { id });
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], LeagueBrandingService.prototype, "orm", void 0);
LeagueBrandingService = __decorate([
    (0, inversify_1.injectable)()
], LeagueBrandingService);
exports.LeagueBrandingService = LeagueBrandingService;
