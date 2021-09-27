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
exports.SchedulingChannelService = void 0;
const core_1 = require("@mikro-orm/core");
const discord_1 = require("@typeit/discord");
const inversify_1 = require("inversify");
const moment_1 = __importDefault(require("moment"));
const League_1 = require("../../models/db/Enums/League");
const Mode_1 = require("../../models/db/Enums/Mode");
const Unicode_1 = require("../../models/db/Enums/Unicode");
const types_1 = require("../types");
const BotPrefixes_1 = require("../../models/db/Enums/BotPrefixes");
let SchedulingChannelService = class SchedulingChannelService {
    async sendInitialPinnedEmbed(fixture) {
        const fixtureChannel = await this.getFixtureChannel(fixture);
        const embed = await this.createPinnedEmbed(fixture);
        const msg = await fixtureChannel.send(embed);
        await msg.pin();
        await this.updatePinnedEmbed(fixture);
    }
    async updatePinnedEmbed(fixture) {
        await fixture.series.init();
        const fixtureChannel = await this.getFixtureChannel(fixture);
        const pinnedEmbedId = await this.getPinnedEmbedId(fixture);
        const pinnedMessage = await fixtureChannel.messages.cache.get(pinnedEmbedId);
        if (!pinnedMessage)
            throw new Error(`Couldn't get pinned message in scheduling channel for fixture with id=${fixture.id}`);
        const embed = await this.createPinnedEmbed(fixture);
        await pinnedMessage.edit(embed);
    }
    async getPinnedEmbedId(fixture) {
        const fixtureChannel = await this.getFixtureChannel(fixture);
        const pins = await fixtureChannel.messages.fetchPinned();
        const msg = pins.last();
        if (!msg)
            throw new Error(`Could not find pinned message in scheduling channel for fixture with id=${fixture.id}`);
        return msg.id;
    }
    async createPinnedEmbed(fixture) {
        const embed = await this.des.getGenericEmbed("Scheduling Status");
        embed.addField("Resources", `Team Colors: [mlesports.gg/colors](https://mlesports.gg/colors)
             Team Profile Pictures: [mlesports.gg/player-pfps](https://mlesports.gg/player-pfps)`);
        embed.addField("Match #", `Match ${fixture.match.matchNumber}`, true);
        embed.addField("Home", await this.dhs.getTeamRole(fixture.home), true);
        embed.addField("Away", await this.dhs.getTeamRole(fixture.away), true);
        const to = (0, moment_1.default)(fixture.match.to).subtract(1, "minutes");
        embed.addField("From", `${Unicode_1.Unicode.CLOCK_1} ${await this.brandingService.getDateTimeString(fixture.match.from)}`, true);
        embed.addField("To", `${Unicode_1.Unicode.CLOCK_11} ${await this.brandingService.getDateTimeString(to.toDate())}`, true);
        const doublesSchedule = await this.fixtureSeriesToModeSchedule(fixture, Mode_1.Mode.DOUBLES);
        if (doublesSchedule)
            embed.addField("Doubles", doublesSchedule);
        const standardSchedule = await this.fixtureSeriesToModeSchedule(fixture, Mode_1.Mode.STANDARD);
        if (standardSchedule)
            embed.addField("Standard", standardSchedule);
        embed.addField("Important Notes", `- *Both teams are required to save and submit replays for __all series__!*
             - Submit replays for this series using the \`${BotPrefixes_1.BotPrefixes.EMILIA}submit [league] [mode]\` command in this channel.
             - If a series is being played on stream, be sure to follow the rules in the [broadcast rulebook](https://mlesports.gg/broadcast-rule-book//).
             - Have Fun!`);
        return embed;
    }
    async fixtureSeriesToModeSchedule(fixture, mode) {
        const schedule = [];
        const i = await fixture.series.init();
        const series = i.getItems().filter(s => s.mode === mode);
        const sortedSeries = series.sort((s1, s2) => League_1.LeagueOrdinals.indexOf(s2.league) - League_1.LeagueOrdinals.indexOf(s1.league));
        for (const s of sortedSeries) {
            if (s.league === League_1.League.UNKNOWN)
                continue;
            let schedAndStream = "";
            if (s.scheduled_time) {
                if (!s.stream_event) {
                    schedAndStream = await this.brandingService.getDateTimeString(s.scheduled_time);
                }
                else {
                    const se = await (0, core_1.wrap)(s.stream_event).init();
                    schedAndStream = `** ${await this.brandingService.getDateTimeString(s.scheduled_time)}  [[STREAMED](${se.channel})]**`;
                }
            }
            schedule.push(`${await this.brandingService.toLeagueEmoji(s.league)} ${schedAndStream}`);
        }
        return schedule.join("\n");
    }
    async getFixtureChannel(fixture) {
        const fixtureChannel = await this.discordClient.channels.cache.get(fixture.channelId);
        if (!fixtureChannel)
            throw new Error(`Could not get scheduling channel for fixture with id=${fixture.id} when sending scheduling pinned embed`);
        return fixtureChannel;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], SchedulingChannelService.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], SchedulingChannelService.prototype, "des", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], SchedulingChannelService.prototype, "dhs", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], SchedulingChannelService.prototype, "brandingService", void 0);
SchedulingChannelService = __decorate([
    (0, inversify_1.injectable)()
], SchedulingChannelService);
exports.SchedulingChannelService = SchedulingChannelService;
