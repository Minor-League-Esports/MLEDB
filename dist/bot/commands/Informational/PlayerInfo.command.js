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
exports.PlayerInfoCommand = void 0;
const discord_1 = require("@typeit/discord");
const MLECommand_1 = require("../../helpers/MLECommand");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const inversify_1 = require("inversify");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const discord_js_1 = require("discord.js");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
const Emojis_1 = require("../../../models/internal/Emojis");
const chrono_node_1 = require("chrono-node");
let PlayerInfoCommand = class PlayerInfoCommand {
    async salary(command) {
        try {
            const player = await this.playerService.getPlayerByDiscordId(command.author.id);
            const salaryEmbed = await this.buildPlayerSalaryEmbed(player);
            await command.reply(salaryEmbed);
        }
        catch (e) {
            await this.printErrorCard(command, e);
        }
    }
    async LOSalary(command) {
        var _a;
        try {
            const player = await this.playerService.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"]);
            if (!player) {
                await this.discordHelperService.safeDm(command.author, await this.des.getGenericEmbed("I couldn't figure out who you're trying to mention."));
                return;
            }
            const salaryEmbed = await this.buildPlayerSalaryEmbed(player);
            await command.reply(salaryEmbed);
        }
        catch (e) {
            await this.printErrorCard(command, e);
        }
    }
    async printErrorCard(command, e) {
        const d = new Date();
        const notInDBEmbed = new discord_js_1.MessageEmbed()
            .setColor(await this.brandingService.getMLEColors())
            .setThumbnail(await this.brandingService.getMLELogoLink())
            .setTitle("This player is not an active MLE Free Agent!")
            .setDescription(`This player does not appear to be a Free Agent in MLE. 
            Please apply for Free Agency using the app in <#435916842343727106>.`)
            .setFooter(`${await this.brandingService.getRandomFooter()} · ${d.toLocaleString("en-US", { timeZone: "America/New_York" })}`);
        await command.reply(notInDBEmbed);
        await this.ls.log(e);
    }
    async buildPlayerSalaryEmbed(player) {
        const d = new Date();
        const playerLeague = player.league;
        const salaryEmbed = new discord_js_1.MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(playerLeague))
            .setThumbnail(await this.brandingService.getLeagueBadge(playerLeague))
            .setTitle(`${player.name}'s Salary Card ${await this.whs.isWhiteHat(player) ? Emojis_1.WhiteHatEmoji.WHITEHAT : ""}`)
            .addField("MLEID", player.mleid, true)
            .addField("League", await this.brandingService.toProperCase(playerLeague), true)
            .addField("Team", await this.brandingService.teamSyntax(player.team.name), true)
            .addField("Salary", player.salary.toFixed(1), true)
            .addField("Scrim Points", await this.es.getScrimPoints(player), true)
            .addField("30 Points Until", await this.es.getLapseDate(player), true)
            //.addField('\u200B','\u200B') TODO: Include if the below is implemented (blank line)
            //TODO: See if Player MMR is required and if so include here
            //TODO: Add Scrim points and Eligibility Information when done with issues.
            .setFooter(`${await this.brandingService.getRandomFooter()} · ${d.toLocaleString("en-US", { timeZone: "America/New_York" })}`);
        return salaryEmbed;
    }
    async scrimPoints(command) {
        var _a, _b;
        const player = await this.playerService.getPlayerByDiscordId(command.author.id);
        const commaArgs = await this.discordHelperService.getCommaArgs(command);
        const rawDate = new Date();
        const dateArg = (_a = commaArgs.shift()) !== null && _a !== void 0 ? _a : rawDate.toString();
        const date = (_b = this.chrono.parseDate(dateArg, rawDate)) !== null && _b !== void 0 ? _b : rawDate;
        await command.reply(await this.des.getGenericEmbed(`You have ${await this.es.getScrimPoints(player, date)} Scrim Points as of ${date.toLocaleString()} UTC.`, undefined, player.league));
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.Chrono),
    __metadata("design:type", chrono_node_1.Chrono)
], PlayerInfoCommand.prototype, "chrono", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], PlayerInfoCommand.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], PlayerInfoCommand.prototype, "brandingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.AuthenticationService),
    __metadata("design:type", Object)
], PlayerInfoCommand.prototype, "authenticationService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], PlayerInfoCommand.prototype, "discordHelperService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimService),
    __metadata("design:type", Object)
], PlayerInfoCommand.prototype, "ss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EligibilityService),
    __metadata("design:type", Object)
], PlayerInfoCommand.prototype, "es", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], PlayerInfoCommand.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.WhiteHatService),
    __metadata("design:type", Object)
], PlayerInfoCommand.prototype, "whs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], PlayerInfoCommand.prototype, "ls", void 0);
__decorate([
    (0, discord_1.Command)("salary"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.PLAYER), (0, RateLimitGuard_1.RateLimitGuard)("salary", 10)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.PLAYER,
        description: "Shows your salary card and basic information",
        documentation: {
            verboseDescription: "Shows your salary information including MLE Name, MLEID, League, Team, Salary, Scrim Points, and Eligibility"
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], PlayerInfoCommand.prototype, "salary", null);
__decorate([
    (0, discord_1.Command)("getSalary :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Shows a player's salary card and information",
        documentation: {
            verboseDescription: "Shows a player's salary information including MLE Name, MLEID, League, Team, Salary, Scrim Points, and Eligibility",
            args: {
                mention: "An MLEID, Discord ID, Ping, or Player Name (must be properly capitalized)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], PlayerInfoCommand.prototype, "LOSalary", null);
__decorate([
    (0, discord_1.Command)("scrimpoints :date"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.PLAYER)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.PLAYER,
        description: "Get your current Scrim Points total.",
        documentation: {
            verboseDescription: "Get your total number of Scrim Points earned, counting only the last 30 days of scrims as of `date`.",
            args: {
                date: "The date at which to consider your scrim points total. Can be a natural language date (e.g. \"next friday\", or \"two weeks ago\"). Defaults to the time of the command being used."
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], PlayerInfoCommand.prototype, "scrimPoints", null);
PlayerInfoCommand = __decorate([
    (0, inversify_1.injectable)()
], PlayerInfoCommand);
exports.PlayerInfoCommand = PlayerInfoCommand;
