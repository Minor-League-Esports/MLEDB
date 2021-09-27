"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.LeagueService = void 0;
const League_1 = require("../../models/db/Enums/League");
const inversify_1 = require("inversify");
let LeagueService = class LeagueService {
    resolveLeague(leagueName) {
        switch (leagueName.toUpperCase()) {
            case "F":
            case "FL":
            case "FOUNDATION":
                return League_1.League.FOUNDATION;
            case "A":
            case "AL":
            case "ACADEMY":
                return League_1.League.ACADEMY;
            case "C":
            case "CL":
            case "CHAMPION":
                return League_1.League.CHAMPION;
            case "M":
            case "ML":
            case "MASTER":
                return League_1.League.MASTER;
            case "P":
            case "PL":
            case "PREMIER":
                return League_1.League.PREMIER;
            default:
                return League_1.League.UNKNOWN;
        }
    }
    getLeagueUp(league) {
        switch (league) {
            case League_1.League.FOUNDATION:
                return League_1.League.ACADEMY;
            case League_1.League.ACADEMY:
                return League_1.League.CHAMPION;
            case League_1.League.CHAMPION:
                return League_1.League.MASTER;
            case League_1.League.MASTER:
                return League_1.League.PREMIER;
            default:
                return League_1.League.UNKNOWN;
        }
    }
    getLeagueDown(league) {
        switch (league) {
            case League_1.League.ACADEMY:
                return League_1.League.FOUNDATION;
            case League_1.League.CHAMPION:
                return League_1.League.ACADEMY;
            case League_1.League.MASTER:
                return League_1.League.CHAMPION;
            case League_1.League.PREMIER:
                return League_1.League.MASTER;
            default:
                return League_1.League.UNKNOWN;
        }
    }
    getMaxRosterSize(league) {
        switch (league) {
            case League_1.League.FOUNDATION:
            case League_1.League.ACADEMY:
            case League_1.League.CHAMPION:
            case League_1.League.MASTER:
                return 8;
            case League_1.League.PREMIER:
                return 5;
            default:
                return 0;
        }
    }
    async discernLeagueDirection(league, newLeague) {
        // It's not a rank up if the league is equal or unknown
        if (league === League_1.League.UNKNOWN ||
            newLeague === League_1.League.UNKNOWN ||
            league === newLeague) {
            return 0;
        }
        // Set which current leagues would cause the new league to be a rank up
        const rankOutLeagues = [];
        if (newLeague === League_1.League.ACADEMY) {
            rankOutLeagues.push(League_1.League.FOUNDATION);
        }
        if (newLeague === League_1.League.CHAMPION) {
            rankOutLeagues.push(League_1.League.ACADEMY);
        }
        if (newLeague === League_1.League.MASTER) {
            rankOutLeagues.push(League_1.League.CHAMPION);
        }
        if (newLeague === League_1.League.PREMIER) {
            rankOutLeagues.push(League_1.League.MASTER);
        }
        // If our current league is in this array, we're ranking up
        // Otherwise we're ranking down
        if (rankOutLeagues.includes(league)) {
            return 1;
        }
        else {
            return -1;
        }
    }
};
LeagueService = __decorate([
    (0, inversify_1.injectable)()
], LeagueService);
exports.LeagueService = LeagueService;
