import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {IHelpCommandService} from "../../../services/HelpCommand/HelpCommandService";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {HelpCommandInfo} from "../../../models/internal/HelpCommandInfo/HelpCommandInfo";
import {MessageEmbed, MessageReaction, User} from "discord.js";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import { CollectorFilterFunction, CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType, MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers";
import { IBrandingService } from "../../../services/Branding/BrandingService";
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

const CONFIRMATION_TIMEOUT_SECONDS = 30;

export abstract class HelpCommand {
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.HelpCommandService) helpCommandService: IHelpCommandService;
    @lazyInject(TYPES.AuthenticationService) AuthenticationService: IAuthenticationService;
    @lazyInject(TYPES.ChannelMapService) channelMapService: IChannelMapService;
    @lazyInject(TYPES.FixtureService) fixtureService: IFixtureService;
    @lazyInject(TYPES.SeriesService) seriesService: ISeriesService;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.StreamEventService) streamEventService: IStreamEventService;

    @Command("stream :id")
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER,
        description: "Claim a scheduled MLE match for your stream",
        documentation: {
            verboseDescription: "Claim a scheduled MLE match for your stream. Claiming a match immediately notifies the teams in the match that you are streaming it.",
            args: {
                id: `The ID of the match you wish to stream, included in the match time embed sent in the match times channel`
            }
        }
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
    )
    @MLECommand()
    async stream(command: CommandMessage): Promise<void> {
        const {id} = command.args;
        if (!id) {
            await command.reply("\`id\` is missing. Please use format \`!stream [id]\`");
            return;
        }

        const series = await this.seriesService.getSeriesById(id);
        if (!series) {
            const msg = await command.reply(`Sorry, I couldn't find a series with id=${id}. Make sure you entered it correctly, or ping ${DiscordRole.BOT_TEAM}.`)
            this.dls.warn(`Error finding series with id=${id} when claiming for stream.\n[Message](${msg.url})`);
            return;
        }

        const fixture = series.fixture;
        if (!fixture) throw new Error(`Could not find fixture on series with id=${id}`);

        const {home, away} = fixture;
        const properLeague = await this.brandingService.toProperCase(series.league);
        const properMode = await this.brandingService.toProperCase(series.mode);
        const confirmationMessage = await command.reply(`You are offering to stream\n${properLeague} League ${properMode}, ${home} vs. ${away} at **${series.scheduled_time}**\nPlease confirm.`);
        
        const confirmationCollector = new MultiMessageCollectorHelper(command);
        
        let isConfirmed = false;
        const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            switch (reaction.emoji.name) {
                case Unicode.CHECKMARK_GREEN:
                    isConfirmed = true;
                    return [CollectorHelperExitStatus.SUCCESS];
                case Unicode.REJECT:
                    reaction.message.edit(`${command.author}, Confirmation cancelled. Please use \`${command.prefix}stream [id]\` again.`);
                    reaction.message.reactions.removeAll();
                    return [CollectorHelperExitStatus.SUCCESS];
                default:
                    return [CollectorHelperExitStatus.WAIT];
            }
        };
        
        // Only let proposer confirm the time
        const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

        // When approved, do this
        const approvalLogic = async () => {
            const streamEvent = this.streamEventService.createStreamEvent({
                channel: 'https://google.com',
                series: series,
                event_time: series.scheduled_time,
                description: 'description',
                format: StreamType.COMPETITIVE
            });

            await command.reply("Success");
        };

        // When user confirms or confirmation collector times out
        confirmationCollector.finally(async () => {
            if (isConfirmed) {
                await approvalLogic();
            } else {
                confirmationMessage.edit(`${command.author}, Sorry, confirmation was cancelled or timed out. Please propose your date/time again.`);
                confirmationMessage.reactions.removeAll();
            }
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