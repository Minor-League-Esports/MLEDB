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
exports.EloWorkerService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
const League_1 = require("../../models/db/Enums/League");
const Unicode_1 = require("../../models/db/Enums/Unicode");
const discord_1 = require("@typeit/discord");
const core_1 = require("@mikro-orm/core");
const BotPrefixes_1 = require("../../models/db/Enums/BotPrefixes");
const OrgTeam_1 = require("../../models/db/Enums/OrgTeam");
let EloWorkerService = class EloWorkerService {
    constructor() {
        this.rankdownStopKey = "StopRankdowns";
    }
    async processAllRankouts(playerEloTuples) {
        var _a;
        const brokenPlayers = [];
        const rankoutPlayers = [];
        const logChannel = await this.ls.getLogChannel();
        const interval = Math.floor(playerEloTuples.length / 15);
        let i = 0;
        const progressBar = () => {
            const full = i > 2
                ? Array(Math.abs(Math.floor((i - 1) / interval))).join("=")
                : "";
            const empty = (playerEloTuples.length - i) > 2
                ? Array(Math.abs(Math.ceil((playerEloTuples.length - i) / interval))).join(" ")
                : "";
            return `\`[${full}${empty}]\``;
        };
        const message = await logChannel.send(progressBar());
        const noRankoutList = await this.getCurrentNoRankdownList();
        await this.ls.log("Ignoring players: " + JSON.stringify(noRankoutList, null, 2));
        for (const [playerId, playerElo] of playerEloTuples) {
            if (noRankoutList.includes(playerId.toString())) {
                await this.ls.log(`Skipping rankout for ${playerId} due to LO intervention.`);
                continue;
            }
            if (i++ % interval === 0) {
                await message.edit(progressBar());
            }
            try {
                const player = await this.playerService.getPlayerById(playerId);
                try {
                    if (playerElo >= 1700) {
                        if (player.league === League_1.League.PREMIER) {
                            await this.ls.log(`${player.name} is performing *exceptionally* well in Premier, and probably needs to go find an org to play for`, `${Unicode_1.Unicode.HANDS_MUSCLE} RLCS TIME ${Unicode_1.Unicode.HANDS_MUSCLE}`);
                            continue;
                        }
                        await this.eloService.processRankOut(player.id, this.leagueService.getLeagueUp(player.league), true);
                        rankoutPlayers.push(player.id);
                    }
                    else if (playerElo < 1300) {
                        if (player.league === League_1.League.FOUNDATION) {
                            await this.ls.log(`${player.name} is performing pooly in Foundation, and probably needs a coach to help them out`, `${Unicode_1.Unicode.ELEVATOR} HELP NEEDED ${Unicode_1.Unicode.ELEVATOR}`);
                            continue;
                        }
                        try {
                            const user = await this.client.users.fetch(player.discordId);
                            const embed = await this.discordEmbedService.getGenericEmbed("Rank Down Available", `You are eligible to rank down.\nRanking down may cause you to be ineligible for playoffs.\nIf you would like to rank down, please run \`${BotPrefixes_1.BotPrefixes.EMILIO}rankdown\`. This will remain available for 24 hours, after which you will be unable to rank down unless notified again.`, this.leagueService.getLeagueDown(player.league));
                            if (((_a = process.env) === null || _a === void 0 ? void 0 : _a.PRODUCTION) === "true") {
                                await user.send(embed);
                            }
                            else {
                                const teams = await player.orgTeams.loadItems();
                                if (teams.some(t => t.orgTeam === OrgTeam_1.OrgTeam.MLEDB_ADMIN)) {
                                    // Player is a developer, and should get the message for debug purposes
                                    await user.send(embed);
                                }
                            }
                            await this.markPlayerRankdownNotice(playerId);
                        }
                        catch (e) {
                            if (!(e instanceof Error))
                                throw e;
                            console.warn(e.message, `Error notifying player ${playerId} of rank down eligibility`);
                        }
                    }
                }
                catch (e) {
                    console.warn(e, `Error changing league or initializing elo for ${playerId}`);
                }
            }
            catch (e) {
                console.warn(e, `Error processing checking elo for ${playerId}`);
                brokenPlayers.push(playerId);
            }
        }
        if (brokenPlayers.length) {
            await this.ls.warn(`I encountered errors with the following players:\n${JSON.stringify(brokenPlayers)}`);
        }
        if (rankoutPlayers.length) {
            await this.ls.log(`I ranked out the following players:\n${JSON.stringify(rankoutPlayers)}`);
        }
        await this.ls.log(Unicode_1.Unicode.HANDS_HANDSHAKE, "Finished Rankouts");
        await this.setCurrentNoRankdownList([]);
        return rankoutPlayers;
    }
    async processSalaryUpdates(playerTuples) {
        const output = [];
        for (const [playerId, playerElo] of playerTuples) {
            const player = await this.playerService.getPlayerById(playerId, false);
            const newSalary = this.eloService.getSalaryByEloAndLeague(playerElo, player.league);
            if (player.salary !== newSalary) {
                await this.ls.log(`${player.id} | ${playerId} | Changing ${player.name}'s salary of ${player.salary} to be ${newSalary}`, "Salary Update");
                player.salary = newSalary;
                output.push(player);
            }
        }
        return output;
    }
    async getCurrentNoRankdownList() {
        const raw = await this.redis.get(this.rankdownStopKey);
        if (!raw) {
            return [];
        }
        else {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed))
                return parsed;
            else {
                throw new Error(`Unexpected value found in redis at key ${this.rankdownStopKey}`);
            }
        }
    }
    async setCurrentNoRankdownList(newVals) {
        await this.redis.set(this.rankdownStopKey, JSON.stringify(newVals));
        return true;
    }
    async preventPlayerRankout(playerId) {
        const rankdownList = await this.getCurrentNoRankdownList();
        if (!rankdownList.includes(playerId.toString())) {
            rankdownList.push(playerId.toString());
            await this.setCurrentNoRankdownList(rankdownList);
        }
        return rankdownList;
    }
    async markPlayerRankdownNotice(playerId) {
        await this.redis.set(`rankdown:${playerId}`, "true", "ex", 86400);
    }
    async checkPlayerRankdownNotice(playerId) {
        return await this.redis.exists(`rankdown:${playerId}`) === 1;
    }
    async clearPlayerRankdownNotice(playerId) {
        await this.redis.del(`rankdown:${playerId}`);
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], EloWorkerService.prototype, "client", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LeagueService),
    __metadata("design:type", Object)
], EloWorkerService.prototype, "leagueService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], EloWorkerService.prototype, "discordEmbedService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], EloWorkerService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.EloService),
    __metadata("design:type", Object)
], EloWorkerService.prototype, "eloService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], EloWorkerService.prototype, "playerService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], EloWorkerService.prototype, "ls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.EloDbService),
    __metadata("design:type", Object)
], EloWorkerService.prototype, "eloDbService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.Redis),
    __metadata("design:type", Object)
], EloWorkerService.prototype, "redis", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.EligibilityService),
    __metadata("design:type", Object)
], EloWorkerService.prototype, "eligibilityService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeasonService),
    __metadata("design:type", Object)
], EloWorkerService.prototype, "seasonService", void 0);
EloWorkerService = __decorate([
    (0, inversify_1.injectable)()
], EloWorkerService);
exports.EloWorkerService = EloWorkerService;
