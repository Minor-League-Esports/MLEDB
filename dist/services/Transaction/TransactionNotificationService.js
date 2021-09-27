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
exports.TransactionNotificationService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
const discord_js_1 = require("discord.js");
const ChannelType_1 = require("../../models/db/Enums/ChannelType");
const Emojis_1 = require("../../models/internal/Emojis");
let TransactionNotificationService = class TransactionNotificationService {
    async getTransactionChannel() {
        const transactionChannelID = await this.channelMapService.getChannelIdByType(ChannelType_1.ChannelType.TRANSACTIONS);
        return await this.client.channels.fetch(transactionChannelID);
    }
    async sendTransactionNotification(message) {
        const transactionChannel = await this.getTransactionChannel();
        await transactionChannel.send(message);
    }
    async getTransactionVerbiage(player, oldTeam, newTeam) {
        var _a;
        const leagueEmoji = Emojis_1.LeagueEmoji[player.league];
        const oldTeamEmoji = await this.brandingService.getEmoji(oldTeam.name);
        switch (newTeam.name) {
            case "RFA":
                return `${leagueEmoji}${oldTeamEmoji} <@${player.discordId}> has been placed on RFA.`;
            case "FA":
                return `${leagueEmoji}${oldTeamEmoji} <@${player.discordId}> has been released to FA.`;
            case "Waivers":
                return `${leagueEmoji}${oldTeamEmoji} <@${player.discordId}> has been placed on the Waiver Wire.`;
            default: {
                let newTeamEmoji = (_a = newTeam === null || newTeam === void 0 ? void 0 : newTeam.branding) === null || _a === void 0 ? void 0 : _a.discordEmojiId;
                if (!newTeamEmoji) {
                    newTeamEmoji = await this.brandingService.getEmoji(newTeam.name);
                }
                return `${leagueEmoji}${oldTeamEmoji}${newTeamEmoji} <@${player.discordId}> has been signed to ${newTeam.name} from ${oldTeam.name}`;
            }
        }
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_js_1.Client)
], TransactionNotificationService.prototype, "client", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ChannelMapService),
    __metadata("design:type", Object)
], TransactionNotificationService.prototype, "channelMapService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], TransactionNotificationService.prototype, "brandingService", void 0);
TransactionNotificationService = __decorate([
    (0, inversify_1.injectable)()
], TransactionNotificationService);
exports.TransactionNotificationService = TransactionNotificationService;
