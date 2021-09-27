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
exports.StandingsService = void 0;
const core_1 = require("@mikro-orm/core");
const inversify_1 = require("inversify");
const types_1 = require("../types");
let StandingsService = class StandingsService {
    async getStandings(season, mode, league) {
        const em = this.orm.em;
        const queryResult = await em.execute(`
SELECT
    TEAM.NAME AS "team_name",
    SERIES.LEAGUE AS "league",
    SERIES.MODE AS "mode",
    COUNT(SERIES_REPLAY) FILTER(WHERE TEAM.NAME = SERIES_REPLAY.WINNING_TEAM_NAME) AS "games_won",
    COUNT(SERIES_REPLAY) FILTER(WHERE TEAM.NAME != SERIES_REPLAY.WINNING_TEAM_NAME) AS "games_lost",
    CAST(COUNT(SERIES_REPLAY) FILTER(WHERE TEAM.NAME = SERIES_REPLAY.WINNING_TEAM_NAME) AS DECIMAL) / CAST(COUNT(SERIES_REPLAY) AS DECIMAL) AS "win_percent",
    COUNT(SERIES_REPLAY) AS "games_played"
FROM TEAM
    INNER JOIN FIXTURE ON FIXTURE.HOME_NAME = TEAM.NAME OR FIXTURE.AWAY_NAME = TEAM.NAME
    INNER JOIN SERIES ON SERIES.FIXTURE_ID = FIXTURE.ID
    INNER JOIN SERIES_REPLAY ON SERIES_REPLAY.SERIES_ID = SERIES.ID
    INNER JOIN MATCH ON FIXTURE.MATCH_ID = MATCH.ID
WHERE MATCH.SEASON = '${season}'
AND SERIES.LEAGUE = '${league}'
AND SERIES.MODE = '${mode}'
GROUP BY TEAM.NAME, SERIES.LEAGUE, SERIES.MODE`);
        const standings = [];
        for (const r of queryResult) {
            const its = {
                team: r["team_name"],
                league: r["league"],
                mode: r["mode"],
                gamesPlayed: Number(r["games_played"]),
                wins: Number(r["games_won"]),
                losses: Number(r["games_lost"]),
                winPercent: Number(r["win_percent"])
            };
            standings.push(its);
        }
        return standings;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], StandingsService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.FixtureService),
    __metadata("design:type", Object)
], StandingsService.prototype, "fs", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeasonService),
    __metadata("design:type", Object)
], StandingsService.prototype, "ss", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], StandingsService.prototype, "ts", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ReportCardsService),
    __metadata("design:type", Object)
], StandingsService.prototype, "rcs", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeriesService),
    __metadata("design:type", Object)
], StandingsService.prototype, "seriesService", void 0);
StandingsService = __decorate([
    (0, inversify_1.injectable)()
], StandingsService);
exports.StandingsService = StandingsService;
