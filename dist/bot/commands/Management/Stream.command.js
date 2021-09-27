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
exports.StreamCommand = void 0;
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const discord_1 = require("@typeit/discord");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const MLECommand_1 = require("../../helpers/MLECommand");
const discord_js_1 = require("discord.js");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const Unicode_1 = require("../../../models/db/Enums/Unicode");
const StreamType_1 = require("../../../models/db/Enums/StreamType");
const StreamEventEmbedService_1 = require("../../../services/StreamEvent/StreamEventEmbedService");
const ChannelType_1 = require("../../../models/db/Enums/ChannelType");
const OrgTeam_1 = require("../../../models/db/Enums/OrgTeam");
const OrgTeamGuard_1 = require("../../guards/OrgTeamGuard");
const TeamService_1 = require("../../../services/Team/TeamService");
class StreamCommand {
    async stream(command) {
        if (command.deletable)
            await command.delete();
        const { id, url } = command.args;
        if (!id) {
            await this.dhs.safeDm(command.author, "`id` is missing. Please use format `!stream [id] [url]`");
            return;
        }
        if (!url) {
            await this.dhs.safeDm(command.author, "`url` is missing. Please use format `!stream [id] [url]`");
            return;
        }
        let series;
        try {
            series = await this.seriesService.getSeriesById(id, ["fixture.match", "fixture.home", "fixture.away", "stream_event"]);
        }
        catch (_a) {
            await this.dhs.safeDm(command.author, `Sorry, I couldn't find a series with an ID of \`${id}\`. Make sure you entered it correctly, or ping \`@Bot Team\`.`);
            this.ls.warn(`Error finding series with id=${id} when claiming for stream`);
            return;
        }
        const fixture = series.fixture;
        if (!fixture)
            throw new Error(`Could not find fixture on series with id=${id}`);
        const { home, away } = fixture;
        const properLeague = await this.brandingService.toProperCase(series.league);
        const properMode = await this.brandingService.toProperCase(series.mode);
        // Check if series is already being streamed
        const prev = (await this.streamEventService.getStreamEvent({ series }))[0];
        if (prev) {
            await this.dhs.safeDm(command.author, `Sorry, you cannot stream series \`${series.id}\` because it has already been claimed and will be streamed on ${prev.channel}.`);
            return;
        }
        if (!series.scheduled_time) {
            await this.dhs.safeDm(command.author, `You cannot stream series \`${series.id}\` because it has not been scheduled yet.`);
            return;
        }
        // When approved, do this
        const approvalLogic = async () => {
            const streamEvent = await this.streamEventService.createStreamEvent({
                channel: url,
                series: series,
                event_time: series.scheduled_time,
                description: `${command.author.username} is streaming the ${properLeague} League ${properMode} ${away.name} @ ${home.name} match.`,
                format: StreamType_1.StreamType.COMPETITIVE,
                discordId: command.author.id
            });
            // Get necessary embeds
            const claimedEmbedForDMs = await this.streamEventEmbedService.getStreamEventClaimedEmbed(streamEvent, StreamEventEmbedService_1.StreamEventEmbedDestination.STREAMER_DMS);
            const claimedEmbedForMatchTimes = await this.streamEventEmbedService.getStreamEventClaimedEmbed(streamEvent, StreamEventEmbedService_1.StreamEventEmbedDestination.MATCH_TIMES_CHANNEL);
            const claimedEmbedForScheduling = await this.streamEventEmbedService.getStreamEventClaimedEmbed(streamEvent, StreamEventEmbedService_1.StreamEventEmbedDestination.SCHEDULING_CHANNEL);
            // DM the claimant
            await this.dhs.safeDm(command.author, claimedEmbedForDMs);
            // Edit original embed to mark it as claimed
            if (series.stream_event_message_id) {
                const matchTimesChannelId = await this.channelMapService.getChannelIdByType(ChannelType_1.ChannelType.MATCH_TIMES);
                const matchTimesChannel = this.discordClient.channels.cache.get(matchTimesChannelId);
                const msg = await matchTimesChannel.messages.fetch(series.stream_event_message_id);
                await msg.react(Unicode_1.Unicode.MICROPHONE);
                await msg.edit(claimedEmbedForMatchTimes);
            }
            else {
                this.ls.warn(`Series with id=${series.id} did not have a \`stream_event_message_id\`, so unable to edit the corresponding stream event offer in the match times channel`);
            }
            // Send stream event embed in scheduling channel to notify teams
            const schedulingChannel = await this.discordClient.channels.cache.get(fixture.channelId);
            await schedulingChannel.send(`${await this.dhs.getTeamRole(await this.teamService.getTeamByName(home.name))} ${await this.dhs.getTeamRole(await this.teamService.getTeamByName(away.name))}`, claimedEmbedForScheduling);
        };
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: `You are offering to stream ${properLeague} League ${properMode}, ${home.name} vs. ${away.name} on *${await this.brandingService.getDateTimeString(series.scheduled_time)}* on <${url}>.\nPlease confirm.`
            },
            onConfirm: {
                message: `Confirmed, you are streaming series \`${series.id}\`.`,
                callback: approvalLogic
            },
            onCancel: {
                message: `Confirmation on streaming series \`${series.id}\` was cancelled. If you still want to stream this match, please run \`${command.prefix}stream ${series.id}\` again.`
            },
            onTimeOut: {
                message: `Confirmation on streaming series \`${series.id}\` timed out. If you still want to stream this match, please run \`${command.prefix}stream ${series.id}\` again.`
            }
        });
    }
    async unstream(command) {
        if (command.deletable)
            command.delete();
        const { id } = command.args;
        if (!id) {
            await this.dhs.safeDm(command.author, "`id` is missing. Please use format `!stream [id]`");
            return;
        }
        let series;
        try {
            series = await this.seriesService.getSeriesById(id, ["fixture.match", "fixture.home", "fixture.away", "stream_event"]);
        }
        catch (_a) {
            await this.dhs.safeDm(command.author, `Sorry, I couldn't find a series with an ID of \`${id}\`. Make sure you entered it correctly, or ping \`@Bot Team\`.`);
            this.ls.warn(`Error finding series with id=${id} when claiming for stream`);
            return;
        }
        const streamEvent = series.stream_event;
        // Check that the unstreamer is the streamer so they can unstream it
        if (!streamEvent || streamEvent.discordId !== command.author.id) {
            await this.dhs.safeDm(command.author, "You have not claimed this stream, therefore you cannot unstream it.");
            return;
        }
        const fixture = series.fixture;
        if (!fixture)
            throw new Error(`Could not find fixture on series with id=${id}`);
        if (!series.scheduled_time)
            throw new Error(`Series with id=${series.id} has no scheduled time (${series.scheduled_time}), but was available to be unstreamed`);
        const { home, away } = fixture;
        const properLeague = await this.brandingService.toProperCase(series.league);
        const properMode = await this.brandingService.toProperCase(series.mode);
        // When approved, do this
        const approvalLogic = async () => {
            if (!streamEvent)
                throw new Error(`streamEvent undefined inside ${command.prefix}unstream approval logic, something bad happened`);
            // Delete StreamEvent entry
            await this.streamEventService.deleteStreamEvent(streamEvent.id);
            // Get necessary embeds
            const availableEmbed = await this.streamEventEmbedService.getStreamEventAvailableEmbed(series);
            const unclaimedEmbedForDMs = await this.streamEventEmbedService.getStreamEventUnclaimedEmbed(streamEvent, StreamEventEmbedService_1.StreamEventEmbedDestination.STREAMER_DMS);
            const unclaimedEmbedForScheduling = await this.streamEventEmbedService.getStreamEventUnclaimedEmbed(streamEvent, StreamEventEmbedService_1.StreamEventEmbedDestination.SCHEDULING_CHANNEL);
            // DM the claimant
            await this.dhs.safeDm(command.author, unclaimedEmbedForDMs);
            // Edit original embed to mark it as not claimed
            if (series.stream_event_message_id) {
                const matchTimesChannelId = await this.channelMapService.getChannelIdByType(ChannelType_1.ChannelType.MATCH_TIMES);
                const matchTimesChannel = this.discordClient.channels.cache.get(matchTimesChannelId);
                const msg = await matchTimesChannel.messages.fetch(series.stream_event_message_id);
                await msg.reactions.removeAll();
                await msg.edit(availableEmbed);
            }
            else {
                this.ls.warn(`Series with id=${series.id} did not have a \`stream_event_message_id\`, so unable to edit the corresponding stream event offer in the match times channel`);
            }
            // Send stream event embed in scheduling channel to notify teams
            const schedulingChannel = await this.discordClient.channels.cache.get(fixture.channelId);
            await schedulingChannel.send(unclaimedEmbedForScheduling);
        };
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: `You **do not** want to stream ${properLeague} League ${properMode}, ${home.name} vs. ${away.name} on *${await this.brandingService.getDateTimeString(series.scheduled_time)}*.\nPlease confirm.`
            },
            onConfirm: {
                message: `Confirmed, you are no longer streaming series \`${series.id}\`.`,
                callback: approvalLogic
            },
            onCancel: {
                message: `Confirmation on un-streaming series \`${series.id}\` was cancelled. If you still want to **un-stream** this match, please run \`${command.prefix}unstream ${series.id}\` again.`
            },
            onTimeOut: {
                message: `Confirmation on un-streaming series \`${series.id}\` timed out. If you still want to **un-stream** this match, please run \`${command.prefix}unstream ${series.id}\` again.`
            }
        });
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], StreamCommand.prototype, "brandingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.HelpCommandService),
    __metadata("design:type", Object)
], StreamCommand.prototype, "helpCommandService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.AuthenticationService),
    __metadata("design:type", Object)
], StreamCommand.prototype, "AuthenticationService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ChannelMapService),
    __metadata("design:type", Object)
], StreamCommand.prototype, "channelMapService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FixtureService),
    __metadata("design:type", Object)
], StreamCommand.prototype, "fixtureService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SeriesService),
    __metadata("design:type", Object)
], StreamCommand.prototype, "seriesService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], StreamCommand.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.StreamEventService),
    __metadata("design:type", Object)
], StreamCommand.prototype, "streamEventService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.StreamEventEmbedService),
    __metadata("design:type", Object)
], StreamCommand.prototype, "streamEventEmbedService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], StreamCommand.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], StreamCommand.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_js_1.Client)
], StreamCommand.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamService),
    __metadata("design:type", TeamService_1.TeamService)
], StreamCommand.prototype, "teamService", void 0);
__decorate([
    (0, discord_1.Command)("stream :id :url"),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        orgTeams: [OrgTeam_1.OrgTeam.AFFILIATE_BROADCASTER],
        description: "Claim a scheduled MLE match for your stream",
        documentation: {
            verboseDescription: "Claim a scheduled MLE match for your stream. Claiming a match immediately notifies the teams in the match that you are streaming it.",
            args: {
                id: "The ID of the match you wish to stream, included in the match time embed sent in the match times channel",
                url: "The URL of your twitch stream, e.g. https://twitch.tv/mlesportsgg"
            }
        }
    }),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, OrgTeamGuard_1.OrgTeamGuard)([OrgTeam_1.OrgTeam.AFFILIATE_BROADCASTER])),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], StreamCommand.prototype, "stream", null);
__decorate([
    (0, discord_1.Command)("unstream :id"),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        orgTeams: [OrgTeam_1.OrgTeam.AFFILIATE_BROADCASTER],
        description: "Un-claim a scheduled MLE match for your stream",
        documentation: {
            verboseDescription: "Un-claim a scheduled MLE match for your stream. Un-claiming a match will allow somebody else to claim it, and immediately notifies the teams in the match that you are no longer streaming it.",
            args: {
                id: "The ID of a match you no longer wish to stream"
            }
        }
    }),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, OrgTeamGuard_1.OrgTeamGuard)([OrgTeam_1.OrgTeam.AFFILIATE_BROADCASTER])),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], StreamCommand.prototype, "unstream", null);
exports.StreamCommand = StreamCommand;
