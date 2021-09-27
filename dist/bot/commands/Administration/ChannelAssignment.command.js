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
exports.ChannelAssignmentCommands = void 0;
const discord_1 = require("@typeit/discord");
const MLECommand_1 = require("../../helpers/MLECommand");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const ChannelType_1 = require("../../../models/db/Enums/ChannelType");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const discord_js_1 = require("discord.js");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
class ChannelAssignmentCommands {
    async assignChannel(message) {
        var _a;
        // Do some fucky null-coalesence stuff to treat missing and misformatted answer the same
        const mentionMatch = ((_a = message.args["channelMention"]) !== null && _a !== void 0 ? _a : "").match(/^<#([\d]+)>$/);
        if (!(mentionMatch && mentionMatch.length)) {
            await message.reply("Please mention the channel you want to use!");
            await this.ls.log(message.args["channelMention"]);
            return;
        }
        const channelId = mentionMatch[1];
        const channelType = parseInt(message.args["channelType"] || "0");
        if (channelType < 2) {
            // Ping soviet and make fun of the developer because Soviet decided that magic numbers are fine
            await message.reply("You should probably ask <@112140878637707264>, until you figure out what you're doing <3");
        }
        await this.channelMapService.createChannelMap(channelId, channelType);
        await message.reply(`OK, ${message.args["channelMention"]} is now designated as a ${channelType.toString()}`);
    }
    async getChannelType(message) {
        var _a;
        const mentionMatch = ((_a = message.args["channelMention"]) !== null && _a !== void 0 ? _a : "").match(/^<#([\d]+)>$/);
        let channelId = message.channel.id;
        let channelName = "";
        let channel;
        if (mentionMatch && mentionMatch[1]) {
            channelId = mentionMatch[1];
            // Nullcheck first
            const _channel = message.client.channels.resolve(channelId);
            if (_channel === null)
                throw new Error("Channel not found!");
            else
                channel = _channel;
        }
        else {
            channel = message.channel;
        }
        let types = await this.channelMapService.getChannelTypesById(channelId);
        if (message.channel instanceof discord_js_1.TextChannel) {
            channelName = `**#${channel.name}**`;
        }
        else if (channel instanceof discord_js_1.DMChannel) {
            channelName = "**Our DM Channel**";
            types = [ChannelType_1.ChannelType.DIRECT_MESSAGE];
        }
        // Type conversion is safe because we check instanceof
        if (types.length)
            await message.reply(`${channelName} has types:\n${types.map(ct => `\`${ct}\``).join("\n")}`);
        else
            await message.reply(`${channelName} has no types!`);
    }
    async unassignChannel(message) {
        const channelType = parseInt(message.args["channelType"] || "0");
        if (channelType < 2) {
            // Ping soviet and make fun of the developer because Soviet decided that magic numbers are fine
            await message.reply("You should probably ask <@112140878637707264>, until you figure out what you're doing <3");
        }
        await this.channelMapService.deleteChannelMapByType(channelType);
        await message.reply(`ChannelType ${channelType} has been cleared and can now be assigned to a new channel.`);
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ChannelMapService),
    __metadata("design:type", Object)
], ChannelAssignmentCommands.prototype, "channelMapService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ChannelAssignmentCommands.prototype, "ls", void 0);
__decorate([
    (0, discord_1.Command)("assignChannel :channelMention :channelType"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Assign a channel type to a discord channel",
        documentation: {
            verboseDescription: `Assign a channel type to a discord channel (${Object.keys(ChannelType_1.ChannelType).join(", ")})`,
            args: {
                channelMention: "The channel to set the type on; use '#channel-name' when typing the channel",
                channelType: "The channel type for the specified channel as a number (Soviet prefers magic numbers compared to more useful parsing)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], ChannelAssignmentCommands.prototype, "assignChannel", null);
__decorate([
    (0, discord_1.Command)("getChannelType :channelMention"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Get the channel type for a channel",
        documentation: {
            verboseDescription: "Get the channel type for a channel",
            args: {
                channelMention: "The channel to get the type from; use '#channel-name' when typing the channel"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], ChannelAssignmentCommands.prototype, "getChannelType", null);
__decorate([
    (0, discord_1.Command)("clearChannelType :channelType"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Remove the channel type from a channel",
        documentation: {
            verboseDescription: "Remove the channel type from a channel",
            args: {
                channelMention: "The channel to remove the type from; use '#channel-name' when typing the channel"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], ChannelAssignmentCommands.prototype, "unassignChannel", null);
exports.ChannelAssignmentCommands = ChannelAssignmentCommands;
