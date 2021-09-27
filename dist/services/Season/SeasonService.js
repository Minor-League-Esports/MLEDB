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
exports.SeasonService = void 0;
const inversify_1 = require("inversify");
const Season_type_1 = require("../../models/db/Season/Season.type");
const types_1 = require("../types");
const core_1 = require("@mikro-orm/core");
let SeasonService = class SeasonService {
    async getAllSeason(populate = false) {
        return this.orm.em.find(Season_type_1.Season, {}, { populate });
    }
    async getSeasonByNumber(seasonNumber, populate = false) {
        return this.orm.em.findOneOrFail(Season_type_1.Season, { seasonNumber }, { populate });
    }
    async getSeasons(query, populate = false) {
        return this.orm.em.find(Season_type_1.Season, query, { populate });
    }
    async createSeason(data) {
        const playerStats = new Season_type_1.Season(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
    async updateSeason(data, seasonNumber) {
        let playerStats = await this.orm.em.findOneOrFail(Season_type_1.Season, { seasonNumber });
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
    /**
     * Returns season where (start_data < now and (end_date > now or end_date is null)) or undefined.
     */
    async getCurrentSeason() {
        const now = new Date();
        const season = await this.orm.em.findOne(Season_type_1.Season, { $or: [
                { "end_date >": now },
                { "end_date": null }
            ] });
        if (season) {
            if (await season.startDate < now) {
                return season;
            }
        }
        else {
            return undefined;
        }
    }
    /**
     * Returns season where (start_date > now and (end_date > now or end_date is null)) or undefined.
     */
    async getUpcomingSeason() {
        const now = new Date();
        const season = await this.orm.em.findOne(Season_type_1.Season, { $or: [
                { "end_date >": now },
                { "end_date": null }
            ] });
        if (season) {
            if (await season.startDate > now) {
                return season;
            }
        }
        else {
            return undefined;
        }
    }
    async getWeek(date) {
        const season = await this.getCurrentSeason();
        if (!season)
            throw new Error();
        if (date < season.startDate)
            return 0;
        const elapsedMillis = date.getTime() - season.startDate.getTime();
        const elapsedDays = elapsedMillis / (1000 * 60 * 60 * 24);
        return Math.floor(elapsedDays / (season.weekLength));
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], SeasonService.prototype, "orm", void 0);
SeasonService = __decorate([
    (0, inversify_1.injectable)()
], SeasonService);
exports.SeasonService = SeasonService;
