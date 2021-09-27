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
exports.SeriesService = void 0;
const inversify_1 = require("inversify");
const Series_type_1 = require("../../models/db/Series/Series.type");
const types_1 = require("../types");
const core_1 = require("@mikro-orm/core");
let SeriesService = class SeriesService {
    async getAllSeries(populate = false) {
        return this.orm.em.find(Series_type_1.Series, {}, { populate });
    }
    async getSeriesById(id, populate = false) {
        return this.orm.em.findOneOrFail(Series_type_1.Series, { id }, { populate });
    }
    async getSeries(query, populate = false) {
        return this.orm.em.find(Series_type_1.Series, query, { populate });
    }
    async createSeries(data) {
        const playerStats = new Series_type_1.Series(data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
    async updateSeries(data, id) {
        let playerStats = await this.orm.em.findOneOrFail(Series_type_1.Series, { id });
        playerStats = Object.assign(playerStats, data);
        await this.orm.em.persistAndFlush([playerStats]);
        return playerStats;
    }
    getScheduledTime(series) {
        if (series.stream_event && series.stream_event.event_time)
            return series.stream_event.event_time;
        return series.scheduled_time;
    }
    async getGamesWon(seriesId, team) {
        const replays = await this.srs.getSeriesReplays({ series: seriesId });
        return replays.reduce((gamesWon, replay) => {
            var _a;
            const winningTeamName = typeof replay.winningTeam === "string" ? replay.winningTeam : (_a = replay.winningTeam) === null || _a === void 0 ? void 0 : _a.name;
            if (winningTeamName === team.name) {
                if (replay.isDummy) {
                    return {
                        dummy: gamesWon.dummy + 1,
                        nonDummy: gamesWon.nonDummy
                    };
                }
                else {
                    return {
                        dummy: gamesWon.dummy,
                        nonDummy: gamesWon.nonDummy + 1
                    };
                }
            }
            else
                return gamesWon;
        }, { nonDummy: 0, dummy: 0 });
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], SeriesService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeriesReplayService),
    __metadata("design:type", Object)
], SeriesService.prototype, "srs", void 0);
SeriesService = __decorate([
    (0, inversify_1.injectable)()
], SeriesService);
exports.SeriesService = SeriesService;
