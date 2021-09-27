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
exports.ScrimChannelService = void 0;
const inversify_1 = require("inversify");
const ChannelType_1 = require("../../models/db/Enums/ChannelType");
const types_1 = require("../types");
const discord_js_1 = require("discord.js");
const League_1 = require("../../models/db/Enums/League");
let ScrimChannelService = class ScrimChannelService {
    constructor() {
        this.leagueToScrimChannel = {
            [League_1.League.UNKNOWN]: ChannelType_1.ChannelType.OPEN_SCRIMS_DEFAULT,
            [League_1.League.FOUNDATION]: ChannelType_1.ChannelType.OPEN_SCRIMS_FOUNDATION,
            [League_1.League.ACADEMY]: ChannelType_1.ChannelType.OPEN_SCRIMS_ACADEMY,
            [League_1.League.CHAMPION]: ChannelType_1.ChannelType.OPEN_SCRIMS_CHAMPION,
            [League_1.League.MASTER]: ChannelType_1.ChannelType.OPEN_SCRIMS_MASTER,
            [League_1.League.PREMIER]: ChannelType_1.ChannelType.OPEN_SCRIMS_PREMIER
        };
        this.leagueToReportChannel = {
            [League_1.League.FOUNDATION]: ChannelType_1.ChannelType.PENDING_SCRIMS_FOUNDATION,
            [League_1.League.ACADEMY]: ChannelType_1.ChannelType.PENDING_SCRIMS_ACADEMY,
            [League_1.League.CHAMPION]: ChannelType_1.ChannelType.PENDING_SCRIMS_CHAMPION,
            [League_1.League.MASTER]: ChannelType_1.ChannelType.PENDING_SCRIMS_MASTER,
            [League_1.League.PREMIER]: ChannelType_1.ChannelType.PENDING_SCRIMS_PREMIER
        };
    }
    async getDefaultScrimChannel() {
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType_1.ChannelType.FALLBACK);
        const scrimChannelId = await this.channelMapService.getChannelIdByType(this.leagueToScrimChannel[League_1.League.UNKNOWN]);
        if (scrimChannelId === fallbackChannelId) {
            throw new Error("Missing Scrim Channel Error: Unable to identify CASUAL scrim channel.");
        }
        else {
            const channel = await this.discordClient.channels.fetch(scrimChannelId);
            if (!channel) {
                throw new Error("Missing Scrim Channel Error: Unable to fetch CASUAL scrim channel.");
            }
            if (channel.type !== "text") {
                throw new Error("Scrim Channel Type Error: CASUAL scrim channel is not of type TEXT.");
            }
            return channel;
        }
    }
    async getLeagueScrimChannel(league) {
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType_1.ChannelType.FALLBACK);
        const scrimChannelId = await this.channelMapService.getChannelIdByType(this.leagueToScrimChannel[league]);
        if (scrimChannelId === fallbackChannelId) {
            throw new Error(`Missing Scrim Channel Error: Unable to identify ${league} scrim channel.`);
        }
        else {
            const channel = await this.discordClient.channels.fetch(scrimChannelId);
            if (!channel) {
                throw new Error(`Missing Scrim Channel Error: Unable to fetch ${league} scrim channel.`);
            }
            if (channel.type !== "text") {
                throw new Error(`Scrim Channel Type Error: ${league} scrim channel is not of type TEXT.`);
            }
            return channel;
        }
    }
    async getLeaguePendingChannel(league) {
        if (league === League_1.League.UNKNOWN) {
            throw new Error("getLeagueReportchannel Error: Cannot get League.UNKNOWN report channel.");
        }
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType_1.ChannelType.FALLBACK);
        const scrimChannelId = await this.channelMapService.getChannelIdByType(this.leagueToReportChannel[league]);
        if (scrimChannelId === fallbackChannelId) {
            throw new Error(`Missing Scrim Channel Error: Unable to identify ${league} scrim channel.`);
        }
        else {
            const channel = await this.discordClient.channels.fetch(scrimChannelId);
            if (!channel) {
                throw new Error(`Missing Scrim Channel Error: Unable to fetch ${league} scrim channel.`);
            }
            if (channel.type !== "text") {
                throw new Error(`Scrim Channel Type Error: ${league} scrim channel is not of type TEXT.`);
            }
            return channel;
        }
    }
    async getScrimChannel(league) {
        try {
            return await this.getLeagueScrimChannel(league);
        }
        catch (e) {
            if (!(e instanceof Error))
                throw e;
            await this.ls.reportException(e, "getScrimChannel");
            return await this.getDefaultScrimChannel();
        }
    }
    async getPendingChannel(league) {
        return await this.getLeaguePendingChannel(league);
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_js_1.Client)
], ScrimChannelService.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ScrimChannelService.prototype, "ls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ChannelMapService),
    __metadata("design:type", Object)
], ScrimChannelService.prototype, "channelMapService", void 0);
ScrimChannelService = __decorate([
    (0, inversify_1.injectable)()
], ScrimChannelService);
exports.ScrimChannelService = ScrimChannelService;
