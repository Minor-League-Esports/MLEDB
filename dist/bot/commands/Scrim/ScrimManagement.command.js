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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.QueueInfoCommand = void 0;
const discord_1 = require("@typeit/discord");
const chrono_node_1 = require("chrono-node");
const inversify_1 = require("inversify");
const moment_1 = __importDefault(require("moment"));
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const MLECommand_1 = require("../../helpers/MLECommand");
let QueueInfoCommand = class QueueInfoCommand {
    async queueInfo(command) {
        var _a;
        let scrim;
        const player = await this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"].slice(1));
        if (!player) {
            scrim = await this.sms.getScrimBySnowflake(command.args["mention"].slice(1));
            if (!scrim) {
                await command.channel.send(await this.des.getGenericEmbed("I couldn't figure out which player or scrim you mentioned."));
                return;
            }
        }
        else {
            scrim = await this.sms.getScrimBySnowflake(player.discordId);
            if (!scrim) {
                await command.channel.send(await this.des.getGenericEmbed(`${player.name} is not queued.`));
                return;
            }
        }
        await this.dhs.safeDm(command.author, {
            content: `${scrim.logTitle}\n\`\`\`${await this.sis.getLogString(scrim)}\`\`\``,
            embed: await this.des.getEmbed(await this.ses.getOptsLobbyInfo(scrim, scrim.hostDiscordId))
        });
    }
    async queueReset(command) {
        var _a;
        const member = (_a = command.mentions.users) === null || _a === void 0 ? void 0 : _a.first();
        if (!member) {
            await command.reply("You must ping someone.");
            return;
        }
        const player = await this.ps.getPlayerByDiscordId(member.id, true);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }
        const scrim = await this.sms.getScrimBySnowflake(player.discordId);
        if (!scrim) {
            await command.reply("Player not queued.");
            return;
        }
        await this.sis.setCancelReason(scrim, "A developer cancelled this scrim.");
        await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
    }
    async queueToggle(command) {
        const bool = await this.sms.setScrimToggle();
        if (bool) {
            command.channel.send(await this.des.getGenericEmbed("New scrims may be made now."));
        }
        else {
            command.channel.send(await this.des.getGenericEmbed("New scrims may no longer be made."));
        }
    }
    async queueToggleBestOf(command) {
        const bool = await this.sms.setBestOfToggle();
        if (bool) {
            command.channel.send(await this.des.getGenericEmbed("New competitive Best Of scrims may be made now."));
        }
        else {
            command.channel.send(await this.des.getGenericEmbed("New competitive Best Of scrims may no longer be made."));
        }
    }
    async queueBan(command) {
        var _a;
        const player = await this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"]);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }
        const isLengthMissing = isNaN(Number(command.args["length"]));
        const tokens = command.commandContent.split(" ");
        // if a length is not provided, we need to pretend it's part of the reason
        let reason = tokens.slice(isLengthMissing ? 2 : 3, tokens.length).join(" ");
        if (!reason.trim().length) {
            reason = "Banned from queuing by a developer or League Operations member, no reason provided.";
        }
        else {
            reason = reason.trim();
        }
        // determine length
        const length = isLengthMissing
            ? await this.sms.getQueueBanDefaultLength(player.discordId)
            : Number(command.args["length"]) * 60;
        // set the ban
        const banOpts = {
            length: length,
            reason: reason
        };
        await this.sms.setQueueBanAndInc(player.discordId, banOpts);
        command.reply(`${player.name} has been queue banned for ${Math.round(length / 60 / 60)} hours, for the following reason:\n\`${banOpts.reason}\``);
    }
    async queueUnban(command) {
        var _a;
        const player = await this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"]);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }
        if (await this.sms.isQueueBanned(player.discordId)) {
            await this.sms.delQueueBan(player.discordId);
            command.reply(`${player.name} is no longer queue banned.`);
        }
        else {
            command.reply(`${player.name} is not queue banned.`);
        }
    }
    async setScrimPointsMultiplier(command) {
        const mult = Number(command.args["mult"]);
        if (isNaN(mult)) {
            command.channel.send(await this.des.getGenericEmbed("Could not parse your multiplier into a number."));
            return;
        }
        // Parse datetime manually because DiscordTS doesn't support spaces in arguments
        const tokens = command.commandContent.split(" ");
        const datetimeString = tokens.slice(1, tokens.length).join(" ");
        const datetime = (0, moment_1.default)(this.chrono.parseDate(datetimeString, new Date(), { forwardDate: true }));
        if (!(datetime === null || datetime === void 0 ? void 0 : datetime.isValid())) {
            command.channel.send(await this.des.getGenericEmbed(`Unable to parse date/time \`${datetimeString}\``));
            return;
        }
        await this.sms.setScrimPointsMultiplier(mult, datetime);
        command.channel.send(await this.des.getGenericEmbed(`Scrim Points Multiplier now set to ${mult.toFixed(2)}\nThis multiplier will reset to 1 at ${datetime.toString()}`));
    }
    async clearScrimPointsMultiplier(command) {
        await this.sms.clearScrimPointsMultiplier();
        const mult = await this.sms.getScrimPointsMultiplier();
        command.channel.send(await this.des.getGenericEmbed(`Scrim Points Multiplier reset to ${mult.toFixed(2)}.`));
    }
    async getScrimPointsMultiplier(command) {
        const mult = await this.sms.getScrimPointsMultiplier();
        command.channel.send(await this.des.getGenericEmbed(`Scrim Points Multiplier is currently ${mult.toFixed(2)}.`));
    }
    async queueWipeAllBans(command) {
        await this.sms.wipeAllQueueBans();
        command.reply("All queue bans have been reset.");
    }
    async queueGetBanCount(command) {
        var _a, _b;
        const player = await this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"]);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }
        const count = await this.sms.getQueueBanCount(player.discordId);
        const defaultBanLength = await this.sms.getQueueBanDefaultLength(player.discordId);
        // if the player is currently banned, set response to be a new string + response
        let response = `${player.name} has been banned ${count} times.\nIf banned right now, they would be banned for ${defaultBanLength / 60 / 60} hours.`;
        if (await this.sms.isQueueBanned(player.discordId)) {
            response = `${player.name} is currently banned until ${(_b = (await this.sms.getQueueBanExpirationDate(player.discordId))) === null || _b === void 0 ? void 0 : _b.toString()}` + "\n" + response;
        }
        command.reply(response);
    }
    async queueSetBanCount(command) {
        var _a;
        const player = await this.ps.resolvePlayer((_a = command.mentions.users.first()) !== null && _a !== void 0 ? _a : command.args["mention"]);
        if (!player) {
            await command.reply("Player not found.");
            return;
        }
        const count = Number(command.args["count"]);
        if (isNaN(count)) {
            command.reply(`${command.args["count"]} is not a number.`);
        }
        else {
            await this.sms.setQueueBanCount(player.discordId, count);
            command.reply(`${player.name}'s queue ban count has been set to ${count}`);
        }
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], QueueInfoCommand.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], QueueInfoCommand.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], QueueInfoCommand.prototype, "ps", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], QueueInfoCommand.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimEmbedService),
    __metadata("design:type", Object)
], QueueInfoCommand.prototype, "ses", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimManagerService),
    __metadata("design:type", Object)
], QueueInfoCommand.prototype, "sms", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], QueueInfoCommand.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerAccountService),
    __metadata("design:type", Object)
], QueueInfoCommand.prototype, "pas", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ReplayFileService),
    __metadata("design:type", Object)
], QueueInfoCommand.prototype, "rfs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.Chrono),
    __metadata("design:type", chrono_node_1.Chrono)
], QueueInfoCommand.prototype, "chrono", void 0);
__decorate([
    (0, discord_1.Command)("qinfo :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Get information about the queue a player is in.",
        documentation: {
            verboseDescription: "Get information about the queue a player is in. If passing a discord Id, please prefix it with any random non-number because numbers are weird."
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], QueueInfoCommand.prototype, "queueInfo", null);
__decorate([
    (0, discord_1.Command)("qReset :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Purge a specific scrim, by pinged user.",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], QueueInfoCommand.prototype, "queueReset", null);
__decorate([
    (0, discord_1.Command)("qToggle"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Toggle the ability to create new scrims.",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], QueueInfoCommand.prototype, "queueToggle", null);
__decorate([
    (0, discord_1.Command)("qToggleBestOf"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Toggle the ability to create competitive Best Of scrims.",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], QueueInfoCommand.prototype, "queueToggleBestOf", null);
__decorate([
    (0, discord_1.Command)("qBan :mention :length :reason"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Ban a player from scrimming for a specified amount of time, in minutes.",
        args: {
            mention: "A Player Disord ID, MLEID, Name, or ping.",
            length: "The number of minutes to ban the player. [optional]",
            reason: "The reason for the ban. Defaults to `\"Banned from queuing by a developer or League Operations member, no reason provided.\"`"
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], QueueInfoCommand.prototype, "queueBan", null);
__decorate([
    (0, discord_1.Command)("qUnban :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Revoke a player's queue ban.",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], QueueInfoCommand.prototype, "queueUnban", null);
__decorate([
    (0, discord_1.Command)("setScrimPointsMultiplier :mult :until"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Set a scrim points multipler until the provided date.",
        documentation: {
            args: {
                mult: "Multiplied by the base scrim points of a scrim, prior to repeated player penalties.",
                until: "How long until the multiplier expires. Can be a natural language date."
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], QueueInfoCommand.prototype, "setScrimPointsMultiplier", null);
__decorate([
    (0, discord_1.Command)("clearScrimPointsMultiplier"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Clear the current scrim points multiplier."
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], QueueInfoCommand.prototype, "clearScrimPointsMultiplier", null);
__decorate([
    (0, discord_1.Command)("getScrimPointsMultiplier"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Get the current scrim points multiplier."
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], QueueInfoCommand.prototype, "getScrimPointsMultiplier", null);
__decorate([
    (0, discord_1.Command)("qWipeAllBans"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Remove all scrim bans by clearing redis of all related keys. Does not delete ban counts.",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], QueueInfoCommand.prototype, "queueWipeAllBans", null);
__decorate([
    (0, discord_1.Command)("qGetBanCount :mention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Get how many times a player has been banned from queue.",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], QueueInfoCommand.prototype, "queueGetBanCount", null);
__decorate([
    (0, discord_1.Command)("qSetBanCount :mention :count"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Set how many times a player has been banned from queue.",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], QueueInfoCommand.prototype, "queueSetBanCount", null);
QueueInfoCommand = __decorate([
    (0, inversify_1.injectable)()
], QueueInfoCommand);
exports.QueueInfoCommand = QueueInfoCommand;
