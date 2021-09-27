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
exports.WaiverService = void 0;
const inversify_1 = require("inversify");
const League_1 = require("../../models/db/Enums/League");
const types_1 = require("../types");
const date_fns_1 = require("date-fns");
const ChannelType_1 = require("../../models/db/Enums/ChannelType");
const discord_1 = require("@typeit/discord");
const discord_js_1 = require("discord.js");
const Mode_1 = require("../../models/db/Enums/Mode");
let WaiverService = class WaiverService {
    async getAllClaims() {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({ match: `${this.getKey()}:*` });
            const claims = [];
            stream.on("data", async (keys) => {
                if (keys.length) {
                    for (const key of keys) {
                        const serializedClaim = await this.redis.get(key);
                        if (serializedClaim) {
                            const offer = JSON.parse(serializedClaim);
                            claims.push(offer);
                        }
                    }
                }
            });
            stream.on("end", () => {
                resolve(claims);
            });
        });
    }
    async createClaim(submitter, player, priority) {
        var _a;
        return {
            teamName: (_a = submitter.team.name) !== null && _a !== void 0 ? _a : submitter.team,
            playerId: player.id,
            league: player.league,
            priority: priority,
            id: await this.getNewClaimId(),
            submitter: submitter.id,
            timestamp: new Date().getTime()
        };
    }
    async deleteClaim(claim) {
        return Boolean(await this.redis.del(this.getClaimKey(claim)));
    }
    async deleteAllClaims() {
        const claims = await this.getAllClaims();
        for (const claim of claims) {
            await this.deleteClaim(claim);
        }
    }
    async saveClaim(claim) {
        return Boolean(await this.redis.set(this.getClaimKey(claim), JSON.stringify(claim)));
    }
    async getClaimsString(claims, includeTeam = false) {
        return (await Promise.all(claims.map(async (e) => {
            const p = await this.ps.getPlayerById(e.playerId);
            return `\`[${e.priority.toString().padStart(3, " ")}] [${p.salary.toFixed(1).padStart(4, "0")}]\`${includeTeam ? ` [${e.teamName}] ` : " "}${p.name} | <@${p.discordId}>`;
        }))).join("\n");
    }
    async getClaimsAuthorString(claims) {
        return (await Promise.all(claims.map(async (e) => {
            const p = await this.ps.getPlayerById(e.playerId);
            return `\`[${p.salary.toFixed(1).padStart(4, "0")}]\` ${p.name} | <@${p.discordId}> -> **${e.teamName}**`;
        }))).join("\n");
    }
    async getClaimEmbedOpts(claims) {
        const optsArr = [];
        for (const league of [League_1.League.FOUNDATION, League_1.League.ACADEMY, League_1.League.CHAMPION, League_1.League.MASTER, League_1.League.PREMIER]) {
            const leagueClaims = claims
                .filter(e => e.league === league)
                .sort((a, b) => {
                if (a.teamName !== b.teamName) {
                    return a.teamName < b.teamName ? -1 : 1;
                }
                return b.priority - a.priority;
            });
            optsArr.push({
                title: `${await this.bs.toProperCase(league)} Waiver Claims`,
                desc: leagueClaims.length ? await this.getClaimsAuthorString(leagueClaims) : "*No claims*",
                league: league,
                includeFooter: false
            });
        }
        return optsArr;
    }
    async getClaimPeriod(date = new Date()) {
        let lastMonday = (0, date_fns_1.add)((0, date_fns_1.nextMonday)(date), { days: -7 });
        // make it midnight becase we add hours later
        lastMonday = (0, date_fns_1.setHours)(lastMonday, 0);
        lastMonday = (0, date_fns_1.setMinutes)(lastMonday, 0);
        lastMonday = (0, date_fns_1.setSeconds)(lastMonday, 0);
        console.log(date, (0, date_fns_1.add)(lastMonday, { days: 1, hours: 16 }), (0, date_fns_1.add)(lastMonday, { days: 4, hours: 18 }));
        return {
            start: (0, date_fns_1.add)(lastMonday, { days: 1, hours: 16 }),
            end: (0, date_fns_1.add)(lastMonday, { days: 3, hours: 18 }) // this Thursday
        };
    }
    async isClaimable(player) {
        return player.team.name !== "Waivers"
            ? `${player.name} is not on Waivers.`
            : undefined;
    }
    async isLegalPriority(priority, team, league) {
        if (priority < 1 || priority > 100) {
            return `Priority of ${priority} is not between 1 and 100 inclusive.`;
        }
        else {
            const claims = await this.getAllClaims();
            if (claims.filter(e => e.teamName === team.name && e.league === league && Number(e.priority) === priority).length) {
                return `Claim with Priority ${priority} already exists.`;
            }
        }
    }
    async isClaimPeriod(date = new Date()) {
        let lastMonday = (0, date_fns_1.add)((0, date_fns_1.nextMonday)(date), { days: -7 });
        lastMonday = (0, date_fns_1.setHours)(lastMonday, 16); // set to 12pm Eastern
        lastMonday = (0, date_fns_1.setMinutes)(lastMonday, 0);
        lastMonday = (0, date_fns_1.setSeconds)(lastMonday, 0);
        if (!(0, date_fns_1.isWithinInterval)(date, {
            start: (0, date_fns_1.add)(lastMonday, { days: 1 }),
            end: (0, date_fns_1.add)(lastMonday, { days: 3 }) // this Thursday
        })) {
            return "It is not currently between Tuesday, 12pm Eastern and Thursday, 12pm Eastern.";
        }
    }
    async isPlayerOnCurrentWaiverPeriod(player, date = new Date()) {
        const pHistory = (await this.phs.getPlayerHistories({
            mleid: player.mleid,
            team: "Waivers"
        }))
            .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
            .shift();
        if (!pHistory) {
            await this.ls.warn(`${player.name} is on Waivers and has no PlayerHistories`, "WARN: isPlayerOnCurrentWaiverPeriod");
        }
        // if there is no player history and the player 
        // was created within the waiver period,
        // they are on the current waiver period.
        const timeToCheck = pHistory ? pHistory.timestamp : player.created_at;
        if (!(0, date_fns_1.isWithinInterval)(timeToCheck, await this.getClaimPeriod(date))) {
            return `${player.name} is not on the current Waiver period.`;
        }
    }
    // TODO: Need to verify that this is working properly because I don't think it is
    // For now, we're just asking franchises to respect that it doesn't work correctly
    async teamHasLeague(team, league) {
        if (await this.teamService.hasFixturesInLeagueAndSeason(team, league)) {
            return `${team.name} do not appear to have a team in ${league}.`;
        }
    }
    async validateClaim(player, team, priority, date = new Date()) {
        const validations = await Promise.all([
            this.isClaimable(player),
            this.isLegalPriority(priority, team, player.league),
            this.isClaimPeriod(date),
            // this.teamHasLeague(team, player.league),
            this.isPlayerOnCurrentWaiverPeriod(player, date)
        ]);
        const errors = (await Promise.all(validations)).filter(e => e);
        if (errors.length) {
            return errors;
        }
    }
    async getWaiverTeams(league) {
        var _a, _b;
        const teams = [];
        // const claims = (await this.getAllClaims()).filter(e => e.league === league);
        const draftOrders = await this.dos.getDraftOrders({
            season: await this.seasonService.getCurrentSeason(),
            league: league,
            round: 1
        });
        const season = await this.seasonService.getCurrentSeason();
        if (!season) {
            throw new Error("Missing season error: season not found");
        }
        const doublesStandings = await this.standingsService.getStandings(season.seasonNumber, Mode_1.Mode.DOUBLES, league);
        const standardStandings = await this.standingsService.getStandings(season.seasonNumber, Mode_1.Mode.STANDARD, league);
        const nonMetaTeams = await this.teamService.getTeams({
            division: {
                name: {
                    $ne: "Meta"
                }
            }
        });
        for (const team of nonMetaTeams) {
            const doublesStanding = doublesStandings.find(e => e.team === team.name);
            const standardStanding = standardStandings.find(e => e.team === team.name);
            teams.push({
                teamName: team.name,
                claims: 0,
                winPercent: Math.max((doublesStanding === null || doublesStanding === void 0 ? void 0 : doublesStanding.winPercent) || 0, (_a = standardStanding === null || standardStanding === void 0 ? void 0 : standardStanding.winPercent) !== null && _a !== void 0 ? _a : 0),
                draftOrder: ((_b = draftOrders.find(e => { var _a, _b; return ((_b = (_a = e.originalTeam) === null || _a === void 0 ? void 0 : _a.name) !== null && _b !== void 0 ? _b : e.originalTeam) === team.name; })) === null || _b === void 0 ? void 0 : _b.pick) || 0
            });
        }
        return teams;
    }
    async setAllWaiversPlayersToFa() {
        const players = await this.ps.getPlayers({ team: { name: "Waivers" } }, ["team"]);
        for (const player of players) {
            await this.transactionService.releasePlayer(player, "FA");
        }
    }
    async processWaivers(date = new Date()) {
        // TODO: this is only here to bypass roster lock for testing
        // roster lock currently prevents waivers from working
        // set the LO flag in the current namespace
        await this.cs.set("isLO", true);
        const allClaims = await this.getAllClaims();
        const claimedPlayers = [];
        const leagues = [
            League_1.League.FOUNDATION,
            League_1.League.ACADEMY,
            League_1.League.CHAMPION,
            League_1.League.MASTER,
            League_1.League.PREMIER
        ];
        // post a list of all the claims for record keeping purposes
        const embedOpts = await this.getClaimEmbedOpts(allClaims);
        // TODO: this needs to be Adi's LO channel type, not on this branch
        const claimsChannelId = await this.cms.getChannelIdByType(ChannelType_1.ChannelType.FALLBACK);
        const claimsChannel = await this.discordClient.channels.fetch(claimsChannelId);
        if (claimsChannel && claimsChannel instanceof discord_js_1.TextChannel) {
            for (const opts of embedOpts) {
                await claimsChannel.send(await this.des.getEmbed(opts));
            }
        }
        // for each league
        for (const league of leagues) {
            await this.ls.log(`WAIVERS: ${league}`);
            const processedClaims = [];
            let leagueClaims = allClaims.filter(e => e.league === league);
            const leaguePlayers = await this.ps.getPlayers({ league: league, team: { name: "Waivers" } }, ["team"]);
            // array of all teams with a claim in this league
            // sorted by claim priority
            const teamsWithClaims = await this.getWaiverTeams(league);
            let count = 0;
            while (teamsWithClaims.length) {
                await this.ls.debug(`WAIVERS: Loop ${count++}`);
                // delete claims for players already claimed
                for (const claim of leagueClaims.filter(c => claimedPlayers.find(p => p.id === c.playerId))) {
                    await this.deleteClaim(claim);
                }
                // filter out claimed player claims and already processed claims
                leagueClaims = leagueClaims.filter(c => !claimedPlayers.find(e => e.id === c.playerId) && !processedClaims.find(e => e.id === c.id));
                // sort teams
                await this.seasonService.getWeek(date) >= 3
                    ? teamsWithClaims.sort(this.sortWaiverTeamsByStandings)
                    : teamsWithClaims.sort(this.sortWaiverTeamsByDraftOrder);
                console.log(JSON.stringify(teamsWithClaims, null, 2));
                // get the team with the next claim
                const claimingTeam = teamsWithClaims.shift();
                if (!claimingTeam) {
                    await this.ls.debug("WAIVERS: No team with claim found.");
                    continue;
                }
                await this.ls.debug(JSON.stringify(claimingTeam), "WAIVERS: Processing claim.");
                const team = await this.teamService.getTeamByName(claimingTeam.teamName, ["players"]);
                // get the team's claims
                const teamClaims = leagueClaims
                    .filter(e => e.teamName === claimingTeam.teamName)
                    .sort((a, b) => b.priority - a.priority);
                // get the team's highest priority claim
                const claim = teamClaims.shift();
                if (!claim) {
                    await this.ls.debug(`WAIVERS: ${team.name}'s claim not found.`);
                    continue;
                }
                // delete the claim from redis because we're processing it literally right now
                processedClaims.push(claim);
                await this.deleteClaim(claim);
                // player has not been modified yet,
                // claim the player to the team
                const claimee = leaguePlayers.find(e => e.id === claim.playerId);
                if (!claimee) {
                    await this.ls.debug(`WAIVERS: ${team.name}'s claim's player not found.`);
                    continue;
                }
                // if signing this player would generate an error, cancel
                // otherwise, sign the player
                const errors = await this.transactionService.verifyClaimPlayer(claimee, team);
                if (errors.length) {
                    await this.ls.warn(errors.join("\n"), `${team.name} failed to claim ${claimee.name} off Waivers.`);
                }
                else {
                    await this.transactionService.signPlayer(claimee, team, await this.transactionService.discernRole(team, claimee));
                    claimedPlayers.push(claimee);
                    await this.ls.debug(JSON.stringify(claimingTeam, null, 2), `${team.name} has claimed ${claimee.name} off Waivers.`);
                }
                // if the team has more claims, put them back
                if (teamClaims.length) {
                    await this.ls.debug(`WAIVERS: ${team.name} has more claims, going back into queue.`);
                    claimingTeam.claims += 1;
                    teamsWithClaims.push(claimingTeam);
                }
            }
        }
        await this.deleteAllClaims();
        await this.setAllWaiversPlayersToFa();
        return claimedPlayers;
    }
    //////////////////////////////////////////
    getKey() {
        return "waivers";
    }
    getClaimKey(claim) {
        return `${this.getKey()}:${claim.id}`;
    }
    async getNewClaimId() {
        var _a;
        const current = (_a = await this.redis.get(`${this.getKey()}_id`)) !== null && _a !== void 0 ? _a : 0;
        const next = Number(current) + 1;
        await this.redis.set(`${this.getKey()}_id`, next);
        return next;
    }
    /**
     * First by number of claims, then by win percentage.
     */
    sortWaiverTeamsByStandings(a, b) {
        if (a.claims !== b.claims) {
            return a.claims - b.claims;
        }
        else if (a.winPercent !== b.winPercent) {
            return Number(a.winPercent) - Number(b.winPercent);
        }
        else {
            return 0;
        }
    }
    /**
     * First by number of claims, then by inverse lottery order (draft pick original owner)
     */
    sortWaiverTeamsByDraftOrder(a, b) {
        if (a.claims !== b.claims) {
            return a.claims - b.claims;
        }
        else if (a.draftOrder !== b.draftOrder) {
            return Number(b.draftOrder) - Number(a.draftOrder);
        }
        else {
            return 0;
        }
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.Redis),
    __metadata("design:type", Object)
], WaiverService.prototype, "redis", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], WaiverService.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], WaiverService.prototype, "bs", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ContextService),
    __metadata("design:type", Object)
], WaiverService.prototype, "cs", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ChannelMapService),
    __metadata("design:type", Object)
], WaiverService.prototype, "cms", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], WaiverService.prototype, "des", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DateTimeService),
    __metadata("design:type", Object)
], WaiverService.prototype, "dts", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], WaiverService.prototype, "ls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], WaiverService.prototype, "ps", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerHistoryService),
    __metadata("design:type", Object)
], WaiverService.prototype, "phs", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeriesService),
    __metadata("design:type", Object)
], WaiverService.prototype, "ss", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeasonService),
    __metadata("design:type", Object)
], WaiverService.prototype, "seasonService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.StandingsService),
    __metadata("design:type", Object)
], WaiverService.prototype, "standingsService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], WaiverService.prototype, "teamService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.TransactionService),
    __metadata("design:type", Object)
], WaiverService.prototype, "transactionService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DraftOrderService),
    __metadata("design:type", Object)
], WaiverService.prototype, "dos", void 0);
WaiverService = __decorate([
    (0, inversify_1.injectable)()
], WaiverService);
exports.WaiverService = WaiverService;
