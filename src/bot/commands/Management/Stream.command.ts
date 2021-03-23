import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {IHelpCommandService} from "../../../services/HelpCommand/HelpCommandService";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {HelpCommandInfo} from "../../../models/internal/HelpCommandInfo/HelpCommandInfo";
import {Client, MessageEmbed, MessageReaction, TextChannel, User} from "discord.js";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import { CollectorFilterFunction, CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType, MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers";
import { Colors, IBrandingService } from "../../../services/Branding/BrandingService";
import { League } from "../../../models/db/Enums/League";
import { Unicode } from "../../../models/db/Enums/Unicode";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import { ChannelMap } from "../../../models/db/ChannelMap/ChannelMap.type";
import { ChannelType } from "../../../models/db/Enums/ChannelType";
import { ChannelMapService, IChannelMapService } from "../../../services/ChannelMap/ChannelMapService";
import { IFixtureService } from "../../../services/Fixture/FixtureService";
import { ISeriesService } from "../../../services/Series/SeriesService";
import { IDiscordLogService } from "../../../services/DiscordLog/DiscordLogService";
import { DiscordRole } from "../../../models/db/Enums/DiscordRole";
import { StreamEvent } from "../../../models/db/StreamEvent/StreamEvent.type";
import { IStreamEventService } from "../../../services/StreamEvent/StreamEventService";
import { StreamType } from "../../../models/db/Enums/StreamType";
import { IDiscordEmbedService } from "../../../services/DiscordEmbedService/DiscordEmbedService";
import { Color } from "../../../models/db/Enums/Color";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";
import { IStreamEventEmbedService, StreamEventEmbedDestination } from "../../../services/StreamEvent/StreamEventEmbedService";
import { Series } from "../../../models/db/Series/Series.type";

const CONFIRMATION_TIMEOUT_SECONDS = 30;

export abstract class StreamCommand {
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.HelpCommandService) helpCommandService: IHelpCommandService;
    @lazyInject(TYPES.AuthenticationService) AuthenticationService: IAuthenticationService;
    @lazyInject(TYPES.ChannelMapService) channelMapService: IChannelMapService;
    @lazyInject(TYPES.FixtureService) fixtureService: IFixtureService;
    @lazyInject(TYPES.SeriesService) seriesService: ISeriesService;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.StreamEventService) streamEventService: IStreamEventService;
    @lazyInject(TYPES.StreamEventEmbedService) streamEventEmbedService: IStreamEventEmbedService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;

    @Command("stream :id :url")
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Claim a scheduled MLE match for your stream",
        documentation: {
            verboseDescription: "Claim a scheduled MLE match for your stream. Claiming a match immediately notifies the teams in the match that you are streaming it.",
            args: {
                id: `The ID of the match you wish to stream, included in the match time embed sent in the match times channel`,
                url: `The URL of your twitch stream, e.g. https://twitch.tv/mlesportsgg`
            }
        }
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
    )
    @MLECommand()
    async stream(command: CommandMessage): Promise<void> {
        if (command.deletable) await command.delete();

        const {id, url} = command.args;
        if (!id) {
            await this.dhs.safeDm(command.author, "\`id\` is missing. Please use format \`!stream [id] [url]\`");
            return;
        }
        if (!url) {
            await this.dhs.safeDm(command.author, "\`url\` is missing. Please use format \`!stream [id] [url]\`");
            return;
        }

        let series: Series;
        try {
            series = await this.seriesService.getSeriesById(id, ["fixture.match", "fixture.home", "fixture.away", "stream_event"]);
        } catch {
            await this.dhs.safeDm(command.author, `Sorry, I couldn't find a series with an ID of \`${id}\`. Make sure you entered it correctly, or ping \`@Bot Team\`.`)
            this.dls.warn(`Error finding series with id=${id} when claiming for stream`);
            return;
        }

        const fixture = series.fixture;
        if (!fixture) throw new Error(`Could not find fixture on series with id=${id}`);

        const {home, away} = fixture;
        const properLeague = await this.brandingService.toProperCase(series.league);
        const properMode = await this.brandingService.toProperCase(series.mode);

        // Check if series is already being streamed
        const prev = (await this.streamEventService.getStreamEvent({series}))[0];
        if(prev) {
            await this.dhs.safeDm(command.author, `Sorry, you cannot stream series \`${series.id}\` because it has already been claimed and will be streamed on ${prev.channel}.`);
            return;
        }

        if (!series.scheduled_time) {
            await this.dhs.safeDm(command.author, `You cannot stream series \`${series.id}\` because it has not been scheduled yet.`);
            return;
        }

        const confirmationMessage = await command.reply(`You are offering to stream ${properLeague} League ${properMode}, ${home.name} vs. ${away.name} on *${await this.brandingService.getDateTimeString(series.scheduled_time)}* on <${url}>.\nPlease confirm.`);
        
        const confirmationCollector = new MultiMessageCollectorHelper(command);
        
        let isConfirmed = false;
        const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            switch (reaction.emoji.name) {
                case Unicode.CHECKMARK_GREEN:
                    isConfirmed = true;
                    return [CollectorHelperExitStatus.SUCCESS];
                case Unicode.REJECT:
                    return [CollectorHelperExitStatus.SUCCESS];
                default:
                    return [CollectorHelperExitStatus.WAIT];
            }
        };
        
        // Only let proposer confirm the time
        const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

        // When approved, do this
        const approvalLogic = async () => {

            const streamEvent = await this.streamEventService.createStreamEvent({
                channel: url,
                series: series,
                event_time: series.scheduled_time,
                description: `${command.author.username} is streaming the ${properLeague} League ${properMode} ${away.name} @ ${home.name} match.`,
                format: StreamType.COMPETITIVE,
                discordId: command.author.id
            });

            // Get necessary embeds
            const claimedEmbedForDMs = await this.streamEventEmbedService.getStreamEventClaimedEmbed(streamEvent, StreamEventEmbedDestination.STREAMER_DMS);
            const claimedEmbedForMatchTimes = await this.streamEventEmbedService.getStreamEventClaimedEmbed(streamEvent, StreamEventEmbedDestination.MATCH_TIMES_CHANNEL);
            const claimedEmbedForScheduling = await this.streamEventEmbedService.getStreamEventClaimedEmbed(streamEvent, StreamEventEmbedDestination.SCHEDULING_CHANNEL);

            // DM the claimant
            await this.dhs.safeDm(command.author, claimedEmbedForDMs);

            // Edit original embed to mark it as claimed
            if (streamEvent.series.stream_event_message_id) {
                const msg = await command.channel.messages.fetch(streamEvent.series.stream_event_message_id);
                await msg.react(Unicode.MICROPHONE);
                await msg.edit(claimedEmbedForMatchTimes);
            } else {
                this.dls.warn(`Series with id=${series.id} did not have a \`stream_event_message_id\`, so unable to edit the corresponding stream event offer in the match times channel`);
            }

            // Send stream event embed in scheduling channel to notify teams
            const schedulingChannel = await this.discordClient.channels.cache.get(fixture.channelId) as TextChannel;
            await schedulingChannel.send(claimedEmbedForScheduling);
        };

        // When user confirms or confirmation collector times out
        confirmationCollector.finally(async () => {
            if (isConfirmed) {
                await approvalLogic();
            } else {
                await this.dhs.safeDm(command.author, `Confirmation on streaming series \`${series.id}\` timed out. If you still want to stream this match, please run \`${command.prefix}stream ${series.id}\` again.`);
            }

            if (confirmationMessage.deletable) await confirmationMessage.delete();
        });

        // Add collector to message
        confirmationCollector.add(confirmationFunc, {
            collectorType: CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: CONFIRMATION_TIMEOUT_SECONDS * 1000,
            filter: filterFunc
        }, {
            resetTimerOnWait: true
        });

        confirmationMessage.react(Unicode.CHECKMARK_GREEN);
        confirmationMessage.react(Unicode.REJECT);

        confirmationCollector.start();
    }

    @Command("unstream :id")
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Un-claim a scheduled MLE match for your stream",
        documentation: {
            verboseDescription: "Un-claim a scheduled MLE match for your stream. Un-claiming a match will allow somebody else to claim it, and immediately notifies the teams in the match that you are no longer streaming it.",
            args: {
                id: `The ID of a match you no longer wish to stream`
            }
        }
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
    )
    @MLECommand()
    async unstream(command: CommandMessage): Promise<void> {
        if (command.deletable) command.delete();

        const {id} = command.args;
        if (!id) {
            await this.dhs.safeDm(command.author, "\`id\` is missing. Please use format \`!stream [id]\`");
            return;
        }

        let series: Series;
        try {
            series = await this.seriesService.getSeriesById(id, ["fixture.match", "fixture.home", "fixture.away", "stream_event"]);
        } catch {
            await this.dhs.safeDm(command.author, `Sorry, I couldn't find a series with an ID of \`${id}\`. Make sure you entered it correctly, or ping \`@Bot Team\`.`)
            this.dls.warn(`Error finding series with id=${id} when claiming for stream`);
            return;
        }

        let streamEvent = series.stream_event;
        // Check that the unstreamer is the streamer so they can unstream it
        if (!streamEvent || streamEvent.discordId !== command.author.id) {
            await this.dhs.safeDm(command.author, `You have not claimed this stream, therefore you cannot unstream it.`);
            return;
        }

        const fixture = series.fixture;
        if (!fixture) throw new Error(`Could not find fixture on series with id=${id}`);

        if (!series.scheduled_time) throw new Error(`Series with id=${series.id} has no scheduled time (${series.scheduled_time}), but was available to be unstreamed`);

        const {home, away} = fixture;
        const properLeague = await this.brandingService.toProperCase(series.league);
        const properMode = await this.brandingService.toProperCase(series.mode);
        const confirmationMessage = await command.reply(`You **do not** want to stream ${properLeague} League ${properMode}, ${home.name} vs. ${away.name} on *${await this.brandingService.getDateTimeString(series.scheduled_time)}*.\nPlease confirm.`);
        
        const confirmationCollector = new MultiMessageCollectorHelper(command);
        
        let isConfirmed = false;
        const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            switch (reaction.emoji.name) {
                case Unicode.CHECKMARK_GREEN:
                    isConfirmed = true;
                    return [CollectorHelperExitStatus.SUCCESS];
                case Unicode.REJECT:
                    return [CollectorHelperExitStatus.SUCCESS];
                default:
                    return [CollectorHelperExitStatus.WAIT];
            }
        };
        
        // Only let proposer confirm the time
        const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

        // When approved, do this
        const approvalLogic = async () => {

            if (!streamEvent) throw new Error(`streamEvent undefined inside ${command.prefix}unstream approval logic, something bad happened`);

            // Delete StreamEvent entry
            await this.streamEventService.deleteStreamEvent(streamEvent.id);

            // Get necessary embeds
            const availableEmbed = await this.streamEventEmbedService.getStreamEventAvailableEmbed(streamEvent.series);
            const unclaimedEmbedForDMs = await this.streamEventEmbedService.getStreamEventUnclaimedEmbed(streamEvent, StreamEventEmbedDestination.STREAMER_DMS);
            const unclaimedEmbedForScheduling = await this.streamEventEmbedService.getStreamEventUnclaimedEmbed(streamEvent, StreamEventEmbedDestination.SCHEDULING_CHANNEL);
            
            // Edit original embed to mark it as not claimed
            if (streamEvent.series.stream_event_message_id) {
                const msg = await command.channel.messages.fetch(streamEvent.series.stream_event_message_id);
                await msg.reactions.removeAll();
                await msg.edit(availableEmbed);
            } else {
                this.dls.warn(`Series with id=${series.id} did not have a \`stream_event_message_id\`, so unable to edit the corresponding stream event offer in the match times channel`);
            }            
            
            // DM the claimant
            await this.dhs.safeDm(command.author, unclaimedEmbedForDMs);

            // Send stream event embed in scheduling channel to notify teams
            const schedulingChannel = await this.discordClient.channels.cache.get(fixture.channelId) as TextChannel;
            await schedulingChannel.send(unclaimedEmbedForScheduling);
        };

        // When user confirms or confirmation collector times out
        confirmationCollector.finally(async () => {
            if (isConfirmed) {
                await approvalLogic();
            } else {
                await this.dhs.safeDm(command.author, `Confirmation on un-streaming series \`${series.id}\` timed out. If you still want to **un-stream** this match, please run \`${command.prefix}unstream ${series.id}\` again.`);
            }

            if (confirmationMessage.deletable) await confirmationMessage.delete();
        });

        // Add collector to message
        confirmationCollector.add(confirmationFunc, {
            collectorType: CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: CONFIRMATION_TIMEOUT_SECONDS * 1000,
            filter: filterFunc
        }, {
            resetTimerOnWait: true
        });

        confirmationMessage.react(Unicode.CHECKMARK_GREEN);
        confirmationMessage.react(Unicode.REJECT);

        confirmationCollector.start();
    }
}