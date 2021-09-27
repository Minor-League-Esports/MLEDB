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
exports.SeriesReplayService = void 0;
const inversify_1 = require("inversify");
const SeriesReplay_type_1 = require("../../models/db/SeriesReplay/SeriesReplay.type");
const types_1 = require("../types");
const core_1 = require("@mikro-orm/core");
let SeriesReplayService = class SeriesReplayService {
    async getAllSeriesReplays(populate = false) {
        return this.orm.em.find(SeriesReplay_type_1.SeriesReplay, {}, { populate });
    }
    async getSeriesReplayById(id, populate = false) {
        return this.orm.em.findOneOrFail(SeriesReplay_type_1.SeriesReplay, { id }, { populate });
    }
    async getSeriesReplays(query, populate = false) {
        return this.orm.em.find(SeriesReplay_type_1.SeriesReplay, query, { populate });
    }
    async updateSeriesReplay(data, id) {
        await this.orm.em.nativeUpdate(SeriesReplay_type_1.SeriesReplay, { id }, { ...data, updated_at: new Date() });
        return await this.orm.em.findOneOrFail(SeriesReplay_type_1.SeriesReplay, { id });
    }
    async createSeriesReplay(data) {
        const seriesReplay = new SeriesReplay_type_1.SeriesReplay(data);
        await this.orm.em.persistAndFlush([seriesReplay]);
        return seriesReplay;
    }
    async deleteSeriesReplay(id) {
        const seriesReplay = await this.getSeriesReplayById(id);
        if (seriesReplay)
            await this.orm.em.removeAndFlush(seriesReplay);
        return seriesReplay;
    }
    async createDummySeriesReplay(seriesId) {
        const seriesReplay = new SeriesReplay_type_1.SeriesReplay({
            duration: -1,
            overtime: false,
            series: seriesId,
            isDummy: true
        });
        await this.createSeriesReplay(seriesReplay);
        return seriesReplay;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], SeriesReplayService.prototype, "orm", void 0);
SeriesReplayService = __decorate([
    (0, inversify_1.injectable)()
], SeriesReplayService);
exports.SeriesReplayService = SeriesReplayService;
