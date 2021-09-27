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
exports.WaiversCommands = void 0;
const discord_1 = require("@typeit/discord");
const date_fns_1 = require("date-fns");
const Queues_1 = require("../../../jobs/Queues");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const BotPrefixes_1 = require("../../../models/db/Enums/BotPrefixes");
const League_1 = require("../../../models/db/Enums/League");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const MLECommand_1 = require("../../helpers/MLECommand");
class WaiversCommands {
    async processWaivers() {
        await Queues_1.WaiverQueue.queue.add("waiver", {});
    }
    async clearAllClaims() {
        await this.ws.deleteAllClaims();
    }
    async getAllClaims(command) {
        if (command.deletable) {
            command.delete();
        }
        const claims = await this.ws.getAllClaims();
        const embedOpts = await this.ws.getClaimEmbedOpts(claims);
        for (const opts of embedOpts) {
            await this.dhs.safeDm(command.author, await this.des.getEmbed(opts));
        }
    }
    async getWaivers(command) {
        if (command.deletable) {
            command.delete();
        }
        if (!command.args["league"]) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("You must provide a league argument."));
            return;
        }
        const league = this.ls.resolveLeague(command.args["league"]);
        if (league === League_1.League.UNKNOWN) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed(`I couldn't resolve ${command.args["league"]} into a league.`));
            return;
        }
        const players = await this.ps.getPlayers({ league: league, team: { name: "Waivers" } }, ["team"]);
        players.sort((a, b) => a.salary - b.salary || a.name < b.name ? -1 : 1);
        await this.dhs.safeDm(command.author, await this.des.getGenericEmbed(`Here is a list of all players on Waivers in ${await this.bs.toProperCase(league)} League.`, `${players.map(p => `\`${p.salary.toFixed(1).padStart(4, "0")}\` | \`${p.mleid}\` | ${p.name} | <@${p.discordId}>`).join("\n")}`, league));
    }
    async getClaimPriorityOrder(command) {
        if (command.deletable) {
            command.delete();
        }
        if (!command.args["league"]) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("You must provide a league argument."));
            return;
        }
        const league = this.ls.resolveLeague(command.args["league"]);
        if (league === League_1.League.UNKNOWN) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed(`I couldn't resolve ${command.args["league"]} into a league.`));
            return;
        }
        const leagueTeams = await this.ws.getWaiverTeams(league);
        await this.seasonService.getWeek(new Date()) >= 3
            ? leagueTeams.sort(this.ws.sortWaiverTeamsByStandings)
            : leagueTeams.sort(this.ws.sortWaiverTeamsByDraftOrder);
        await this.dhs.safeDm(command.author, await this.des.getGenericEmbed(`${await this.bs.toProperCase(league)} League Priority Order`, `${leagueTeams.map(p => `\`(${p.draftOrder.toString().padStart(2, "0")})\` \`(${p.winPercent.toFixed(3)})\` ${p.teamName}`).join("\n")}`, league));
    }
    async getclaims(command) {
        var _a, _b, _c, _d, _e;
        if (command.deletable) {
            command.delete();
        }
        const team = await this.ts.getTeamByPlayerDiscordId(command.author.id);
        const claims = (await this.ws.getAllClaims()).filter(e => e.teamName === team.name);
        const [fl, al, cl, ml, pl] = [
            claims.filter(e => e.league === League_1.League.FOUNDATION)
                .sort((a, b) => b.priority - a.priority),
            claims.filter(e => e.league === League_1.League.ACADEMY)
                .sort((a, b) => b.priority - a.priority),
            claims.filter(e => e.league === League_1.League.CHAMPION)
                .sort((a, b) => b.priority - a.priority),
            claims.filter(e => e.league === League_1.League.MASTER)
                .sort((a, b) => b.priority - a.priority),
            claims.filter(e => e.league === League_1.League.PREMIER)
                .sort((a, b) => b.priority - a.priority)
        ];
        const now = new Date();
        const claimPeriod = await this.ws.getClaimPeriod(now);
        const diffDays = (0, date_fns_1.differenceInDays)(claimPeriod.end, now);
        const diffHours = (0, date_fns_1.differenceInHours)(claimPeriod.end, (0, date_fns_1.add)(now, { days: diffDays }));
        const diffMinutes = (0, date_fns_1.differenceInMinutes)(claimPeriod.end, (0, date_fns_1.add)(now, { days: diffDays, hours: diffHours }));
        const strArr = [];
        for (const diff of [[diffDays, `${diffDays} days`], [diffHours, `${diffHours} hours`], [diffMinutes, `${diffMinutes} minutes`]]) {
            if (diff[0] > 0) {
                strArr.push(diff[1]);
            }
        }
        const claimString = (0, date_fns_1.isWithinInterval)(now, claimPeriod)
            ? `**Claims are currently open.**\nClaims will close in ${strArr.join(", ")}.`
            : "**Claims are currently closed.**";
        const embedOpts = {
            title: `${team.name} Waiver Claims`,
            desc: `
A list of all pending waiver claims for your team.
Each Thursday during the regular season, all Waiver claims are processed.
In reverse standings order, each team gets their highest-priority claim processed, then they move to the end of the order.

When submitting claims, your provided \`priority\` must be unique.
Higher priority values are processed first.

In order to change the priority of an already-submitted claim,
use \`${BotPrefixes_1.BotPrefixes.EMILIO}unclaim [mention]\` to cancel the claim, 
then use \`${BotPrefixes_1.BotPrefixes.EMILIO}claim [priority] [mention]\` to resubmit.

${claimString}`,
            fields: []
        };
        if (pl.length) {
            (_a = embedOpts.fields) === null || _a === void 0 ? void 0 : _a.push({
                name: "Premier Claims",
                text: await this.ws.getClaimsString(pl)
            });
        }
        if (ml.length) {
            (_b = embedOpts.fields) === null || _b === void 0 ? void 0 : _b.push({
                name: "Master Claims",
                text: await this.ws.getClaimsString(ml)
            });
        }
        if (cl.length) {
            (_c = embedOpts.fields) === null || _c === void 0 ? void 0 : _c.push({
                name: "Champion Claims",
                text: await this.ws.getClaimsString(cl)
            });
        }
        if (al.length) {
            (_d = embedOpts.fields) === null || _d === void 0 ? void 0 : _d.push({
                name: "Academy Claims",
                text: await this.ws.getClaimsString(al)
            });
        }
        if (fl.length) {
            (_e = embedOpts.fields) === null || _e === void 0 ? void 0 : _e.push({
                name: "Foundation Claims",
                text: await this.ws.getClaimsString(fl)
            });
        }
        await this.dhs.safeDm(command.author, await this.des.getTeamEmbed(team.name, embedOpts));
    }
    async claim(command) {
        var _a;
        if (command.deletable) {
            command.delete();
        }
        // Parse all the needed args using helper functions
        const [priority, author, claimee] = await Promise.all([
            Number(parseInt(command.args["priority"])),
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"], ["team"])
        ]);
        // Make sure everything is defined
        if (!priority || isNaN(priority)) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Claim Failed", "I could not parse your priority argument."));
            return;
        }
        if (!author) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Claim Failed", "You are not a player. How did you become staff?"));
            return;
        }
        if (!claimee) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Claim Failed", "I couldn't figure out who you're trying to claim."));
            return;
        }
        // Validate the claim
        const errors = await this.ws.validateClaim(claimee, author.team, priority);
        if (errors === null || errors === void 0 ? void 0 : errors.length) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Claim Failed", errors.join("\n")));
            return;
        }
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: await this.des.getGenericEmbed("Confirm Claim", `Please confirm that you wish to submit a claim for <@${claimee.discordId}> off of Waivers.`, claimee.league)
            },
            onConfirm: {
                message: await this.des.getGenericEmbed("Claim Confirmed", `You have submitted a claim for <@${claimee.discordId}> off of Waivers.`, claimee.league),
                callback: async () => {
                    const claim = await this.ws.createClaim(author, claimee, priority);
                    await this.ws.saveClaim(claim);
                }
            },
            onCancel: {
                message: await this.des.getGenericEmbed("Claim Cancelled", `You have cancelled a claim for <@${claimee.discordId}> off of Waivers.`, claimee.league)
            },
            onTimeOut: {
                message: await this.des.getGenericEmbed("Claim Timed Out", "You took too long to confirm.", claimee.league)
            }
        });
    }
    async unclaim(command) {
        var _a;
        if (command.deletable) {
            command.delete();
        }
        // Parse all the needed args using helper functions
        const [author, claimee] = await Promise.all([
            this.ps.resolvePlayer(command.author.id, ["team"]),
            this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"], ["team"])
        ]);
        // Make sure everything is defined
        if (!author) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Unclaim Failed", "You are not a player. How did you become staff?."));
            return;
        }
        if (!claimee) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Unclaim Failed", "I couldn't figure out who you're trying to unclaim."));
            return;
        }
        const claims = (await this.ws.getAllClaims())
            .filter(e => e.teamName === author.team.name)
            .filter(e => e.playerId === claimee.id);
        if (claims.length !== 1) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("Unclaim Failed", `I couldn't identify the claim from ${author.team.name} on <@${claimee.discordId}>.`, claimee.league));
            return;
        }
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: await this.des.getGenericEmbed("Unclaim Confirmation", `Please confirm that you wish to revoke your claim on <@${claimee.discordId}>.`, claimee.league)
            },
            onConfirm: {
                message: await this.des.getGenericEmbed("Unclaim Confirmed", `You have revoked your claim on <@${claimee.discordId}>.`, claimee.league),
                callback: async () => {
                    await this.ws.deleteClaim(claims[0]);
                }
            },
            onCancel: {
                message: await this.des.getGenericEmbed("Unclaim Confirmation", `You still have a claim on <@${claimee.discordId}>.`, claimee.league)
            },
            onTimeOut: {
                message: await this.des.getGenericEmbed("Unclaim Confirmation", "Your revokation timed out.", claimee.league)
            }
        });
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], WaiversCommands.prototype, "bs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], WaiversCommands.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], WaiversCommands.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LeagueService),
    __metadata("design:type", Object)
], WaiversCommands.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], WaiversCommands.prototype, "ps", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], WaiversCommands.prototype, "ts", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.WaiverService),
    __metadata("design:type", Object)
], WaiversCommands.prototype, "ws", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SeasonService),
    __metadata("design:type", Object)
], WaiversCommands.prototype, "seasonService", void 0);
__decorate([
    (0, discord_1.Command)("processWaivers"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Add waivers to the queue.",
        documentation: {
            verboseDescription: "Add a waiver job to the queue. WARNING: Will probably get messy since this is supposed to run at a set interval."
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], WaiversCommands.prototype, "processWaivers", null);
__decorate([
    (0, discord_1.Command)("clearAllClaims"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Delete all claims from Redis.",
        documentation: {
            verboseDescription: "Delete all claims from redis."
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], WaiversCommands.prototype, "clearAllClaims", null);
__decorate([
    (0, discord_1.Command)("getAllClaims"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Get a list of all open claims from Redis.",
        documentation: {
            verboseDescription: "Get a list of all open claims from redis."
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], WaiversCommands.prototype, "getAllClaims", null);
__decorate([
    (0, discord_1.Command)("getWaivers :league"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF,
        description: "Get a list of all players currently on Waivers, by League.",
        documentation: {
            verboseDescription: "Get a list of all players currently on Waivers, by League.",
            args: {
                league: "A league."
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], WaiversCommands.prototype, "getWaivers", null);
__decorate([
    (0, discord_1.Command)("getClaimPriorityOrder :league"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Get the list of priority order for the specified league.",
        documentation: {
            verboseDescription: "Get the list of priority order for the specified league.",
            args: {
                league: "A league."
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], WaiversCommands.prototype, "getClaimPriorityOrder", null);
__decorate([
    (0, discord_1.Command)("getclaims"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF,
        description: "Get a list of all claims currently made by your team.",
        documentation: {
            verboseDescription: "Get a list of all claims currently made by your team.",
            args: {
                league: "A league."
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], WaiversCommands.prototype, "getclaims", null);
__decorate([
    (0, discord_1.Command)("claim :priority :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF,
        description: "Submit a claim for a player on Waivers.",
        documentation: {
            verboseDescription: "Submit a claim for a player on Waivers. Signing the player must be a legal transaction to work.",
            args: {
                priority: "The order in which your claims are processed during Waivers processing. Higher = earlier.",
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], WaiversCommands.prototype, "claim", null);
__decorate([
    (0, discord_1.Command)("unclaim :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.FRANCHISE_STAFF,
        description: "Revoke a claim your franchise has made for a player.",
        documentation: {
            verboseDescription: "Revoke a claim your franchise has made for a player.",
            args: {
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], WaiversCommands.prototype, "unclaim", null);
exports.WaiversCommands = WaiversCommands;
