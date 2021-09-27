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
exports.StreamEventEmbedService = exports.StreamEventEmbedDestination = void 0;
const inversify_1 = require("inversify");
const Unicode_1 = require("../../models/db/Enums/Unicode");
const BrandingService_1 = require("../Branding/BrandingService");
const types_1 = require("../types");
var StreamEventEmbedDestination;
(function (StreamEventEmbedDestination) {
    StreamEventEmbedDestination[StreamEventEmbedDestination["STREAMER_DMS"] = 0] = "STREAMER_DMS";
    StreamEventEmbedDestination[StreamEventEmbedDestination["MATCH_TIMES_CHANNEL"] = 1] = "MATCH_TIMES_CHANNEL";
    StreamEventEmbedDestination[StreamEventEmbedDestination["SCHEDULING_CHANNEL"] = 2] = "SCHEDULING_CHANNEL";
})(StreamEventEmbedDestination = exports.StreamEventEmbedDestination || (exports.StreamEventEmbedDestination = {}));
let StreamEventEmbedService = class StreamEventEmbedService {
    async getStreamEventAvailableEmbed(series) {
        const embed = await this.getStreamEventEmbed(series);
        embed.setTitle(`${Unicode_1.Unicode.QUESTION} Series Available ${Unicode_1.Unicode.QUESTION}`);
        embed.setDescription(`To claim this match for your stream, please use \`!stream ${series.id} [url]\`.\nThe teams playing the match will be notified immediately that their match is being streamed by you.`);
        embed.addField("Claim ID", series.id, true);
        return embed;
    }
    async getStreamEventClaimedEmbed(streamEvent, dest) {
        if (!streamEvent.series)
            throw new Error(`StreamEvent with id=${streamEvent.id} has no associated series (${streamEvent.series})`);
        const embed = await this.getStreamEventEmbed(streamEvent.series);
        let desc;
        switch (dest) {
            case StreamEventEmbedDestination.STREAMER_DMS:
                desc = `To unclaim this series, run \`!unstream ${streamEvent.series.id}\`.`;
                break;
            case StreamEventEmbedDestination.MATCH_TIMES_CHANNEL:
                desc = `If you would like to be a co-caster on this stream, react with ${Unicode_1.Unicode.MICROPHONE} to let the streamer know!`;
                break;
            case StreamEventEmbedDestination.SCHEDULING_CHANNEL: desc = "Make sure you follow the [rules for streamed matches](https://docs.google.com/document/d/19Bm1ZUYn28Txnkgu8Qu3exOWH_6M65VkVez3_VCS7ho/edit).";
        }
        embed.setTitle(`${Unicode_1.Unicode.VIDEO_CAMERA} Series Streamed ${Unicode_1.Unicode.VIDEO_CAMERA}`);
        embed.setDescription(`This series will be streamed ${dest !== StreamEventEmbedDestination.STREAMER_DMS && streamEvent.discordId ? `by <@${streamEvent.discordId}>` : ""} on ${streamEvent.channel}.\n${desc}`);
        if (dest !== StreamEventEmbedDestination.SCHEDULING_CHANNEL)
            embed.addField("Claim ID", streamEvent.series.id, true);
        embed.setColor(BrandingService_1.Colors.TWITCH_PURPLE);
        embed.setThumbnail("https://cdn.mlesports.dev/public/img/Twitch-Icon.png");
        return embed;
    }
    async getStreamEventUnclaimedEmbed(streamEvent) {
        if (!streamEvent.series)
            throw new Error(`StreamEvent with id=${streamEvent.id} has no associated series (${streamEvent.series})`);
        const embed = await this.getStreamEventEmbed(streamEvent.series);
        embed.setTitle(`${Unicode_1.Unicode.REJECT} Series Not Streamed ${Unicode_1.Unicode.REJECT}`);
        embed.setDescription(`This series will no longer be streamed on ${streamEvent.channel}.`);
        return embed;
    }
    async getStreamEventEmbed(series) {
        var _a;
        const embed = await this.des.getEmbed({
            includeColor: true,
            includeTimestamp: true,
            includeFooter: true,
            includeLogo: true
        });
        if (!series.scheduled_time)
            throw new Error(`When trying to send streamEvent embed, series with id=${series.id} has no scheduled time (${series.scheduled_time})`);
        if (!series.fixture)
            throw new Error(`When trying to send streamEvent embed, series with id=${series.id} has no associated fixture (${series.fixture})`);
        embed
            .addField("Match", (_a = series.fixture) === null || _a === void 0 ? void 0 : _a.match.matchNumber, true)
            .addField("League", await this.brandingService.toProperCase(series.league), true)
            .addField("Gamemode", await this.brandingService.toProperCase(series.mode), true)
            .addField("Home", series.fixture.home.name, true)
            .addField("Away", series.fixture.away.name, true)
            .addField(Unicode_1.Unicode.ZERO_WIDTH_SPACE, Unicode_1.Unicode.ZERO_WIDTH_SPACE, true)
            .addField("Series Time", await this.brandingService.getDateTimeString(series.scheduled_time), true);
        return embed;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], StreamEventEmbedService.prototype, "des", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], StreamEventEmbedService.prototype, "dhs", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], StreamEventEmbedService.prototype, "brandingService", void 0);
StreamEventEmbedService = __decorate([
    (0, inversify_1.injectable)()
], StreamEventEmbedService);
exports.StreamEventEmbedService = StreamEventEmbedService;
