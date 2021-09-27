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
exports.TeamService = void 0;
const core_1 = require("@mikro-orm/core");
const Team_type_1 = require("../../models/db/Team/Team.type");
const inversify_1 = require("inversify");
const types_1 = require("../types");
const Role_1 = require("../../models/db/Enums/Role");
const discord_js_1 = require("discord.js");
const Fixture_type_1 = require("../../models/db/Fixture/Fixture.type");
let TeamService = class TeamService {
    async getTeamByMLEID(mleid) {
        const player = await this.playerService.getPlayerByMLEID(mleid, ["team"]);
        return player.team;
    }
    async getTeamByPlayerDiscordId(discordId, populate = false) {
        const player = await this.playerService.getPlayerByDiscordId(discordId, ["team"]);
        return this.getTeamByName(player.team.name, populate);
    }
    async getTeamByName(teamName, populate = false) {
        switch (teamName.toUpperCase()) {
            case "FA":
            case "RFA":
            case "FP":
                break;
            default:
                teamName = teamName.charAt(0).toUpperCase() + teamName.slice(1).toLowerCase();
                break;
        }
        return this.orm.em.findOneOrFail(Team_type_1.Team, { name: teamName }, { populate });
    }
    async getAverageSalaryForTeam(team, league) {
        await team.players.init();
        let output;
        if (league) {
            const leaguePlayers = team.players.getItems().filter(p => p.league.toLowerCase() === league.toLowerCase());
            if (leaguePlayers.length === 0)
                output = 0;
            else
                output = leaguePlayers.reduce((v, p) => v + p.salary, 0) / leaguePlayers.length;
        }
        else {
            output = team.players.getItems().reduce((v, p) => v + p.salary, 0) / team.players.count();
        }
        return Math.round(output * 100) / 100;
    }
    async getTotalSalaryForTeam(team, league) {
        if (league) {
            const leaguePlayers = team.players.getItems().filter(p => p.league.toLowerCase() === league.toLowerCase());
            if (leaguePlayers.length === 0)
                return 0;
            return leaguePlayers.reduce((v, p) => v + p.salary, 0);
        }
        else {
            return team.players.getItems().reduce((v, p) => v + p.salary, 0);
        }
    }
    async getPlayers(team, league, includeNonPlaying = false) {
        const players = team.players.getItems().filter(p => p.role !== Role_1.Role.NONE || includeNonPlaying);
        if (league) {
            return players.filter(p => p.league.toLowerCase() === league.toLowerCase());
        }
        else {
            return players;
        }
    }
    async getCaptains(team) {
        if (!team.captains)
            return [];
        if (team.captains.isInitialized(true)) {
            //map the TeamToCaptain to its player, and filter out any undefined entries, then cast to Player[]
            return team.captains.getItems().map(ttc => ttc.player).filter(p => p != undefined);
        }
        else {
            return (await team.captains.loadItems()).map(ttc => ttc.player).filter(p => p != undefined);
        }
    }
    getAllTeams(populate = false) {
        return this.orm.em.find(Team_type_1.Team, {}, { populate });
    }
    getMetaTeams() {
        return this.orm.em.find(Team_type_1.Team, { division: { name: "Meta" } });
    }
    getTeams(q, populate = false) {
        return this.orm.em.find(Team_type_1.Team, Object.assign(q), { populate });
    }
    async createTeam(data) {
        const team = new Team_type_1.Team(data);
        await this.orm.em.persistAndFlush([team]);
        return team;
    }
    async flushTeam(team) {
        await this.orm.em.persistAndFlush(team);
        return team;
    }
    async populateTeam(team, populate) {
        return this.orm.em.populate(team, populate);
    }
    async updateTeam(data, name) {
        let team = await this.orm.em.findOneOrFail(Team_type_1.Team, { name });
        team = Object.assign(team, data);
        await this.orm.em.persistAndFlush([team]);
        return team;
    }
    async getExtraSalaryCap(team, league) {
        const cap = await this.salaryCapService.getSalaryCapByLeague(league);
        const teamSalary = await this.getTotalSalaryForTeam(team, league);
        return cap - teamSalary;
    }
    async resolveTeam(data, populate = false) {
        // Teams are teams
        if (data instanceof Team_type_1.Team) {
            return data;
        }
        if (data instanceof discord_js_1.Role || data instanceof discord_js_1.GuildChannel) {
            try {
                return this.getTeamByName(data.name);
            }
            catch (_a) {
                // don't care about this error
            }
        }
        // Name
        if (isNaN(Number(data)) && typeof data === "string") {
            try {
                return this.getTeamByName(data, populate);
            }
            catch (_b) {
                // don't care about this error
            }
        }
        // MLEID, Discord ID?
        if (!isNaN(Number(data))) {
            try {
                return this.getTeamByMLEID(data);
            }
            catch (_c) {
                // don't care about this error
            }
            try {
                return this.getTeamByPlayerDiscordId(data);
            }
            catch (_d) {
                // don't care about this error
            }
        }
    }
    async getTeamsByLeague(league, season) {
        var _a;
        season = season !== null && season !== void 0 ? season : (_a = (await this.seasonService.getCurrentSeason())) === null || _a === void 0 ? void 0 : _a.seasonNumber;
        if (!season) {
            throw new Error("Missing Season Error: season not provided and current season not found");
        }
        const teams = (await this.getAllTeams()).filter(async (e) => await this.hasFixturesInLeagueAndSeason(e, league, season));
        return teams;
    }
    async hasFixturesInLeagueAndSeason(team, league, season) {
        var _a, _b, _c;
        season = season !== null && season !== void 0 ? season : (_a = (await this.seasonService.getCurrentSeason())) === null || _a === void 0 ? void 0 : _a.seasonNumber;
        if (!season) {
            throw new Error("Missing Season Error: season not provided and current season not found");
        }
        const qb = this.orm.em.createQueryBuilder(Fixture_type_1.Fixture)
            .select("*")
            .where({
            series: {
                league: league
            },
            match: {
                season: {
                    seasonNumber: season
                }
            },
            $or: [{
                    home: {
                        name: (_b = team.name) !== null && _b !== void 0 ? _b : team
                    }
                },
                {
                    away: {
                        name: (_c = team.name) !== null && _c !== void 0 ? _c : team
                    }
                }]
        }, "$and")
            .limit(1);
        const results = await qb.getResultList();
        return Boolean(results.length);
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], TeamService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], TeamService.prototype, "playerService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SalaryCapService),
    __metadata("design:type", Object)
], TeamService.prototype, "salaryCapService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeasonService),
    __metadata("design:type", Object)
], TeamService.prototype, "seasonService", void 0);
TeamService = __decorate([
    (0, inversify_1.injectable)()
], TeamService);
exports.TeamService = TeamService;
