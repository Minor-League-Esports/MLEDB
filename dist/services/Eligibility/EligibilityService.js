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
exports.EligibilityService = void 0;
const core_1 = require("@mikro-orm/core");
const date_fns_1 = require("date-fns");
const inversify_1 = require("inversify");
const types_1 = require("../types");
let EligibilityService = class EligibilityService {
    constructor() {
        // config table? 
        this.requiredScrimPoints = 30;
        // TODO: this shouldn't be hard-coded
        // this date is April 8th, 12pm Eastern, the draft lock for Season 12
        this.draftLockCutoffTimestamp = new Date(1617897600000);
    }
    /**
     * Return the number of players from a scrim a player has already seen.
     *
     * TODO: The cutoff date for scrims is weird, not as simple as "30 days ago".
     * Scrims are invalid as of the Monday following the scrim's 30th day on record.
     * This is because we want to group together when players' eligibility points are vacated,
     * so that nobody is ever shocked by a mid-week ineligibility case.
     */
    async getPlayedWithCounts(playerId, asOf = new Date()) {
        const pwc = await this.orm.em.execute(`
        SELECT COUNT(DISTINCT s.id),
                psc2.player_id AS PlayedWith
            FROM PLAYER_STATS_CORE PSC
            INNER JOIN series_replay sr on sr.id = PSC.replay_id
            INNER JOIN series se on se.id = sr.series_id
            INNER JOIN scrim s on se.scrim_id = s.id
            INNER JOIN player_stats_core psc2 on psc2.replay_id = sr.id AND psc2.player_id <> PSC.player_id
            WHERE psc.player_id = ${playerId}
                AND S.CREATED_AT > '${(0, date_fns_1.addDays)(asOf, -30).toISOString()}'
            GROUP BY psc2.player_id
            HAVING COUNT(DISTINCT s.ID) > 1
        `);
        return pwc;
    }
    async getModifiedScrimPoints(scrimId, playerId) {
        const scrim = await this.ss.getScrimById(scrimId);
        const pwc = await this.getPlayedWithCounts(playerId);
        let count = 0;
        for (const player of await this.ss.getPlayersFromScrim(scrimId)) {
            if (pwc.find(e => e.playedwith === player.id)) {
                count++;
            }
        }
        // -10% for each player you've already played with
        const modValue = scrim.baseScrimPoints * (1 - (count / 10));
        // Scrims are always worth at least 1 point
        if (Math.floor(modValue) < 1) {
            return 1;
        }
        return Math.floor(modValue);
    }
    async getCutoffDate(date = new Date()) {
        const cutoffDate = await this.dts.getPreviousMondayForDate(date, false);
        cutoffDate.setDate(cutoffDate.getDate() - 30);
        return cutoffDate;
    }
    async getScrimPoints(player, date = new Date()) {
        const cutoff = await this.getCutoffDate(date);
        const eds = await this.eds.getEligibilityDatas({
            player: player.id,
            created_at: {
                "$gt": cutoff
            }
        });
        return eds.map(e => e.scrimPoints).reduce((a, b) => a + b, 0);
    }
    async getLapseDate(player) {
        const cutoffDateTuple = await this.eds.getCutoffDateForPlayer(player.id, await this.getCutoffDate());
        if (!cutoffDateTuple.length) {
            return "Ineligible";
        }
        const [lapseDate] = cutoffDateTuple;
        return lapseDate.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "2-digit" });
    }
    // TODO: implement this
    async isEligible(player, date) {
        return this.isEligibleAtLeastOnceWithinInterval(player, await this.getCutoffDate(date !== null && date !== void 0 ? date : new Date()), date !== null && date !== void 0 ? date : new Date());
    }
    // I did this because I only wanted to need to query the database one time,
    // rather than once per eds
    async isEligibleAtLeastOnceWithinInterval(player, startDate, endDate = new Date(), options, premierCheck) {
        // get eligibility data within the given period (inclusive)
        // We need to check if they were eligible at any point during this period, which means we must include datas starting at the cutoff date for this player
        // i.e. If I am eli gible right now, and I run this function with a start date of yesterday and today, but haven't scrimmed since last week, we must use the cutoff date to properly include those values.
        const adjustedStartDate = (0, date_fns_1.addDays)(startDate, -30);
        if (!premierCheck && await this.ps.wasPlayerPremierLeagueInInterval(player, startDate, endDate)) {
            /*
                If a player was in PL in this interval, and they have been eligible at any point in the season, they are eligible because PL + 1 eligibility = good to go
             */
            const result = await this.isEligibleAtLeastOnceWithinInterval(player, this.draftLockCutoffTimestamp, new Date(), options, true);
            // If the start of our interval is after the draftLockCutoffTimestamp, then the interval we are checking falls fully into the interval we just checked, meaning we can use that result if it is false.
            if (result || startDate.getTime() > this.draftLockCutoffTimestamp.getTime()) {
                return result;
            }
        }
        const eds = (await this.eds.getEligibilityDatas({
            player: player.id,
            created_at: {
                $gte: adjustedStartDate,
                $lte: endDate
            }
        })).sort((a, b) => a.created_at.getTime() - b.created_at.getTime());
        if (options === null || options === void 0 ? void 0 : options.addPoints) {
            eds.push(...options.addPoints);
        }
        const playerSuspensions = await this.ps.getSuspensionsForPlayerInInterval(player, startDate, endDate);
        const suspendedEdIds = [];
        const playerSuspended = (ed) => {
            // Use memo to reduce time cost
            if (suspendedEdIds.includes(ed.id))
                return true;
            const isSuspended = playerSuspensions.some(ps => (0, date_fns_1.isWithinInterval)(ed.created_at, {
                start: ps.from,
                end: ps.to
            }));
            if (isSuspended)
                suspendedEdIds.push(ed.id);
            return isSuspended;
        };
        for (let i = 0; i < eds.length; i++) {
            const ed = eds[i];
            // If there are no more elements after current, then ed must be at least 30 scrim points or the player was not eligible
            if (i + 1 >= eds.length)
                return ed.scrimPoints >= 30 && !playerSuspended(ed);
            // Iterate through all remaining elements of eds that are within 30 days of ed
            const stopTime = (0, date_fns_1.addDays)(ed.created_at, 30);
            // Running total
            let sum = ed.scrimPoints;
            for (let j = i + 1; j < eds.length && eds[j].created_at.getTime() <= stopTime.getTime(); j++) {
                const ed2 = eds[j];
                sum += ed2.scrimPoints;
                if (sum >= 30 && !playerSuspended(ed2)) {
                    return true;
                }
            }
        }
        return false;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], EligibilityService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DateTimeService),
    __metadata("design:type", Object)
], EligibilityService.prototype, "dts", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimService),
    __metadata("design:type", Object)
], EligibilityService.prototype, "ss", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.EligibilityDataService),
    __metadata("design:type", Object)
], EligibilityService.prototype, "eds", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], EligibilityService.prototype, "ls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], EligibilityService.prototype, "ps", void 0);
EligibilityService = __decorate([
    (0, inversify_1.injectable)()
], EligibilityService);
exports.EligibilityService = EligibilityService;
