import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { Client, Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { MLECommand } from "../../helpers/MLECommand";
import { IAuthenticationService } from "../../../services/Authentication/AuthenticationService";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { IFixtureService } from "../../../services/Fixture/FixtureService";
import { ILeagueService } from "../../../services/League/LeagueService";
import { League } from "../../../models/db/Enums/League";
import { Chrono } from "chrono-node";
import { Collection, Message, MessageEmbed, MessageReaction, Role, TextChannel, User } from "discord.js";
import { IBrandingService } from "../../../services/Branding/BrandingService";
import { IModeService } from "../../../services/Mode/ModeService";
import moment from "moment";
import "moment-timezone";
import {
    CollectorFilterFunction,
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    CollectorType,
    MultiMessageCollectorHelper,
} from "../../helpers/CollectorHelpers";
import { Redis } from "ioredis";
import { Mode } from "../../../models/db/Enums/Mode";
import { Fixture } from "../../../models/db/Fixture/Fixture.type";
import { Unicode } from "../../../models/db/Enums/Unicode";
import { ISeriesService } from "../../../services/Series/SeriesService";
import { SeriesInput } from "../../../models/db/Series/Series.inputs";
import { RateLimitGuard } from "../../guards/RateLimitGuard";
import { IChannelMapService } from "../../../services/ChannelMap/ChannelMapService";
import { ChannelType } from "../../../models/db/Enums/ChannelType";
import { IStreamEventEmbedService } from "../../../services/StreamEvent/StreamEventEmbedService";

/**
 * UX TESTING
 *
 * Terms:
 * - TeamA vs TeamB
 * - Confirmation: When the proposer confirms the match time parsed by chrono-node
 * - Approval: When the opposite team approves a proposed match time
 *
 * Input validation
 *     - !schedule
 *         - League exists
 *         - League parsing
 *         - Mode exists
 *         - Mode parsing
 *         - Allowed modes (2s and 3s, not 1s currently)
 *         - Date/time exists
 *         - Date/time parsing
 *         - Date/time within match start/end
 *     - !scheduleApprove
 *         - Same as !schedule
 *         - Date/time matches proposed date/time for league/mode combination
 *
 * !schedule <league> <mode> <date/time>
 * !schedule cl 2s tonight 8pm
 *
 * After match approval expected results
 *     - The approval embed is edited to say match time approved
 *     - Both teams are pinged
 *     - A final embed is sent containing information about the scheduled match
 *         - "Match time confirmed"
 *         - TODO: Instructions on how to change the scheduled time
 *         - Match number
 *         - Home/Away teams
 *         - Gamemode
 *         - Match date/time
 *     - The bot message at the top of the channel is updated with the match time (jk, this will be done in a future story)
 *
 *      ==== !schedule ====
 * | ? | When TeamA proposes a date/time
 * | y |     - See "Input validation"
 * | y |     - The bot reacts with confirm and cancel
 * | y |     - The bot displays the proposed time for confirmation
 * | ? |     - Only the author can use the reactions
 * | y |     - The author can confirm their proposal
 * | y |     - The author can cancel their proposal
 * | y |     - Their proposal times out after 30 seconds
 * | y |     - Another date/time cannot be proposed until the previous one times out/is cancelled
 *
 * | y | When confirmation message times out
 * | y |     - Reactions disappear
 * | y |     - Message is edited to say confirmation timed out
 * | y |     - Redis is cleaned up
 *
 * | y | When confirmation is cancelled
 * | y |     - Reactions disappear
 * | y |     - Message is edited to to say confirmation was cancelled
 * | y |     - Redis is cleaned up
 *
 * | y | When TeamA confirms a proposed time
 * | y |     - The confirmation message is deleted
 * | y |     - The approval embed appears
 * | y |     - The approval embed shows league, mode, and proposed time
 * | y |     - The approval embed has proper branding (thumbnail and color)
 * | y |     - The approval embed pings opposite team in message and in embed
 * | y |     - The approval embed has checkmark and reject reactions
 * | y |     - The approval embed times out after 5 minutes
 * | y |     - The proposing team cannot approve
 * | y |     - Anybody can reject the proposal
 *
 * | y | When a proposal is rejected
 * | y |     - The embed is edited to say who rejected the proposal
 * | y |     - The embed still shows the league, gamemode, and proposed time
 * | y |     - Redis is cleaned up
 *
 * | ? | When TeamB approves a time proposed by TeamA
 * | ? |     - See "After match approval expected results"
 *
 * | y | When the approval embed times out
 * | y |     - The approval embed still shows league, mode, and proposed time
 * | y |     - The approval embed still has proper branding (thumbnail and color)
 * | y |     - The approval embed still pings opposite team in message and in embed
 * | y |     - The approval embed is edited to include the !scheduleApprove command information
 * | y |     - The reactions are removed
 *      ===================
 *
 *      ==== !scheduleApprove ====
 * | y | When TeamB approves a proposed time from TeamA
 * | y |     - See "After match approval expected results"
 * | y | When TeamB tries to approve a match not yet proposed by TeamA
 * | y |     - Descriptive error message
 * | y |     - No other action
 * | y | When TeamB tries to approve a match proposed by TeamB
 * | y |     - Descriptive error message
 * | y |     - No other action
 * | ? | When somebody on neither team tries to approve a proposed match (cant test because cant see the channel without team roles)
 * | ? |     - Descriptive error message
 * | ? |     - No other action
 * | y | When somebody on *both* teams approves a match (admin force approve)
 * | y |     - See "After match approval expected results"
 * | y | When TeamB approves a proposed time from TeamA *before* the approval embed has timed out
 * | y |     - Everything works as expected
 * | y |     - See "After match approval expected results"
 *      ==========================
 */

const CONFIRMATION_TIMEOUT_SECONDS = 30;
const APPROVAL_TIMEOUT_MINUTES = 5;

export abstract class ScheduleMatchCommand {
    @lazyInject(TYPES.AuthenticationService)
    AuthenticationService: IAuthenticationService;
    @lazyInject(TYPES.Redis) Redis: Redis;
    @lazyInject(TYPES.BrandingService) BrandingService: IBrandingService;
    @lazyInject(TYPES.FixtureService) FixtureService: IFixtureService;
    @lazyInject(TYPES.LeagueService) LeagueService: ILeagueService;
    @lazyInject(TYPES.ModeService) ModeService: IModeService;
    @lazyInject(TYPES.Chrono) chrono: Chrono;
    @lazyInject(TYPES.SeriesService) seriesService: ISeriesService;
    @lazyInject(TYPES.ChannelMapService) channelMapService: IChannelMapService;
    @lazyInject(TYPES.StreamEventEmbedService)
    streamEventEmbedService: IStreamEventEmbedService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;

    findFixtureFromChannelId = async (channelId: string): Promise<Fixture> => {
        const fixtures = await this.FixtureService.getFixtures({ channelId }, true);
        if (fixtures.length > 1) {
            const fixtureIds = fixtures.map(f => f.id);
            throw new Error(
                `Multiple fixtures found with matching 'channelId' when scheduling (ids: [${fixtureIds}], channelId: ${channelId})`
            );
        }
        return fixtures[0];
    };

    parseCommandAndValidate = async (
        command: CommandMessage,
        fixture: Fixture,
        commandName: string
    ): Promise<ParsedCommand | undefined> => {
        const { league, mode } = command.args;

        if (!league) {
            await command.reply(
                `League is missing, please use format \`${command.prefix}${commandName} [league] [mode] [date/time]\``
            );
            return undefined;
        }
        if (!mode) {
            await command.reply(
                `Mode is missing, please use format \`${command.prefix}${commandName} [league] [mode] [date/time]\``
            );
            return undefined;
        }

        // Parse league
        const leagueEnum: League = this.LeagueService.resolveLeague(league.toString());
        if (leagueEnum === League.UNKNOWN) {
            await command.reply(`Unknown league \`${league}\``);
            return undefined;
        }

        // Parse mode
        let modeEnum: Mode;
        try {
            modeEnum = this.ModeService.resolveMode(mode.toString());
        } catch (error) {
            await command.reply(`Unknown mode \`${mode}\``);
            return undefined;
        }
        if (!(modeEnum === Mode.STANDARD || modeEnum === Mode.DOUBLES)) {
            await command.reply(
                `Sorry, I can't schedule a series for ${await this.BrandingService.toProperCase(
                    modeEnum
                )}. Please schedule a series for Standard or Doubles modes.`
            );
            return undefined;
        }

        // Parse datetime manually because DiscordTS doesn't support spaces in arguments
        const tokens = command.commandContent.split(" ");
        const datetimeString = tokens.slice(3, tokens.length).join(" ");

        const datetime = moment(
            this.chrono.parseDate(datetimeString, new Date(), {
                forwardDate: true,
            })
        );
        if (!datetime || !datetime.isValid()) {
            await command.reply(`Unable to parse date/time \`${datetimeString}\``);
            return undefined;
        }

        // Check if submitted time is within match time bounds
        const start = moment(fixture.match.from);
        const end = moment(fixture.match.to);

        if (datetime.isBefore(start)) {
            await command.reply(
                `Input date/time (${this.momentToString(
                    datetime
                )}) cannot occur before the match period starts (${this.momentToString(start)})`
            );
            return;
        }
        if (datetime.isAfter(end)) {
            await command.reply(
                `Input date/time (${this.momentToString(
                    datetime
                )}) cannot occur after the match period ends (${this.momentToString(end)})`
            );
            return;
        }
        if (datetime.isBefore(moment())) {
            await command.reply(`Input date/time (${this.momentToString(datetime)}) cannot be in the past.`);
            return;
        }

        return {
            league: leagueEnum,
            mode: modeEnum,
            datetime: datetime,
        };
    };

    momentToString = (m: moment.Moment): string => {
        return m
            .tz("America/New_York")
            .format("dddd, MMM Do, h:mma z")
            .replace(/E[SD]T$/, "ET");
    };

    /**
     * Find a key's value in Redis.
     * @param redisKey The key to search Redis for.
     * @returns The found RedisValue or null; or returns undefined if the key did not exist in Redis
     */
    redisGet = async (redisKey: RedisKey): Promise<RedisValue | null | undefined> => {
        const redisValue = await this.Redis.get(redisKey.toString());
        if (!redisValue) return undefined;
        return RedisValue.fromString(redisValue);
    };

    /**
     * Add a key/value pair to Redis.
     * @param redisKey The key to set.
     * @param redisValue The value to set.
     * @returns True if adding the key/value pair was successful, false otherwise.
     */
    redisSet = async (redisKey: RedisKey, redisValue: RedisValue | null): Promise<boolean> => {
        const key = redisKey.toString();
        const value = JSON.stringify(redisValue);
        const s = await this.Redis.set(key, value);
        return s === "OK";
    };

    /**
     * Delete a key/value pair from Redis.
     * @param redisKey The key to find for deletion.
     * @returns True if deletion was successful, false otherwise.
     */
    redisDel = async (redisKey: RedisKey): Promise<boolean> => {
        return Boolean(await this.Redis.del(redisKey.toString()));
    };

    doesUserHaveRole = (user: User, role: Role, channelRoles: Collection<string, Role>): boolean => {
        const userRoles = channelRoles.filter(role => role.members.has(user.id));
        return userRoles.keyArray().includes(role.id);
    };

    getTeamRoles = (command: CommandMessage, fixture: Fixture, channelRoles: Collection<string, Role>): TeamRoles => {
        if (!channelRoles) throw new Error(`No roles found in channel ${command.channel.id}`);
        const homeRole = channelRoles.find(role => role.name === fixture.home.name);
        if (!homeRole) throw new Error(`Couldn't find Home team role in channel ${command.channel.id}`);
        const awayRole = channelRoles.find(role => role.name === fixture.away.name);
        if (!awayRole) throw new Error(`Couldn't find Away team role in channel ${command.channel.id}`);

        return { homeRole, awayRole };
    };

    handleApproval = async (
        command: CommandMessage,
        approvalMessage: Message,
        league: League,
        mode: Mode,
        datetime: moment.Moment,
        fixture: Fixture,
        homeRole: Role,
        awayRole: Role
    ): Promise<void> => {
        const properLeague = await this.BrandingService.toProperCase(league);
        const properMode = await this.BrandingService.toProperCase(mode);

        // DB and redis processing
        const input = new SeriesInput();
        input.scheduled_time = datetime.toDate();

        const series = fixture.series.getItems().find(series => series.league === league && series.mode === mode);
        if (!series) {
            throw new Error(`Unable to find series on fixture=${fixture.id} with league=${league} and mode=${mode}`);
        }
        await this.seriesService.updateSeries(input, series.id);

        await this.redisDel(new RedisKey(league, mode, command.channel.id));

        // Update embeds
        approvalMessage.reactions.removeAll();
        const editedApprovalEmbed = new MessageEmbed()
            .setColor(await this.BrandingService.getColorByLeague(league))
            .setThumbnail(await this.BrandingService.getLeagueBadge(league))
            .setTitle(`${Unicode.QUESTION} Approve Series Scheduling ${Unicode.QUESTION}`)
            .setDescription("Series time approved.")
            .addField("League", properLeague, true)
            .addField("Gamemode", properMode, true)
            .addField("Series Time", this.momentToString(datetime))
            .setFooter(
                `${await this.BrandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US", {
                    timeZone: "America/New_York",
                })}`
            );
        approvalMessage.edit(editedApprovalEmbed);

        // TODO maybe instead of sending another message here, we edit the very top message in the channel that has all the match times?
        // But also I would still like it to ping both teams when a schedule is confirmed...
        const approvedEmbed = new MessageEmbed()
            .setColor(await this.BrandingService.getColorByLeague(league))
            .setThumbnail(await this.BrandingService.getLeagueBadge(league))
            .setTitle(
                `${Unicode.CHECKMARK_GREEN} ${properLeague} League ${properMode} Series Confirmed ${Unicode.CHECKMARK_GREEN}`
            )
            .setDescription(`Series time approved for ${properLeague} League ${properMode}.`) // TODO how do they change a submitted/approved time?
            .addField("Match", `Match ${fixture.match.matchNumber}`, true)
            .addField("League", properLeague, true)
            .addField("Gamemode", properMode, true)
            .addField("Home", homeRole, true)
            .addField("Away", awayRole, true)
            .addField("Series Time", this.momentToString(datetime))
            .setFooter(
                `${await this.BrandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US", {
                    timeZone: "America/New_York",
                })}`
            );
        await command.channel.send(`${homeRole} ${awayRole}`, approvedEmbed);

        // Pinned embed is updated in the StreamEvent/Series event subscribers

        // Notify match times channel so affiliate streamers can pick it up
        const matchTimesChannelId = await this.channelMapService.getChannelIdByType(ChannelType.MATCH_TIMES);
        const matchTimesChannel = this.discordClient.channels.cache.get(matchTimesChannelId) as TextChannel;

        const streamEventEmbed = await this.streamEventEmbedService.getStreamEventAvailableEmbed(series);
        const streamEventMessage = await matchTimesChannel.send(streamEventEmbed);

        const input2 = new SeriesInput();
        input2.stream_event_message_id = streamEventMessage.id;
        await this.seriesService.updateSeries(input2, series.id);
    };

    @Command("schedule :league :mode :datetime")
    @Infos({
        authTier: AuthenticationTier.CAPTAIN,
        description: "Schedule a series",
        documentation: {
            verboseDescription: "Schedule a series for a given league/mode combination",
            args: {
                league: "The league to schedule the series for",
                mode: "The mode to schedule the series for",
                datetime:
                    "The date/time when the series will be played; this argument has no specific format, whatever you type will be parsed behind the scenes",
            },
        },
    })
    @Guard(RequestContextGuard, RateLimitGuard("schedule", 3), AuthenticationGuard(AuthenticationTier.CAPTAIN))
    @MLECommand()
    async schedule(command: CommandMessage): Promise<void> {
        const channelId = command.channel.id;
        const fixture = await this.findFixtureFromChannelId(channelId);
        if (!fixture) throw new Error(`Could not find fixture for channel id ${channelId}`);

        const parsedCommand = await this.parseCommandAndValidate(command, fixture, "schedule");
        if (!parsedCommand) return;
        const { league, mode, datetime } = parsedCommand;

        const properLeague = await this.BrandingService.toProperCase(league);
        const properMode = await this.BrandingService.toProperCase(mode);

        const series = fixture.series.getItems().find(s => s.league === league && s.mode === mode);
        if (!series)
            throw new Error(`Could not find series with league=${league}, mode=${mode}, fixture_id=${fixture.id}`);
        if (series.stream_event) {
            let response = `You cannot schedule a series time for ${properLeague} League ${properMode} because it is being played on stream (<${series.stream_event.channel}>)`;
            const eventTime = series.stream_event?.event_time;
            if (eventTime) {
                response += ` on ${this.momentToString(moment(eventTime))}.`;
            } else {
                response += ".";
            }
            await command.reply(response);
            return;
        }

        const redisKey = new RedisKey(league, mode, channelId);

        // Check if a schedule has already been proposed for this league/mode combination
        const v = await this.redisGet(redisKey);
        if (v === null) {
            command.reply(
                `Sorry, a series time has already been proposed for ${properLeague} League ${properMode}. Please cancel the proposal before proposing a new time.`
            );
            return;
        } else if (v !== undefined) {
            command.reply(
                `Sorry, a series time is already pending approval for ${properLeague} League ${properMode}. Please reject the pending approval before proposing a new time.`
            );
            return;
        }

        // Put temp key in Redis so that the command can't be run multiple times for same league/mode combination
        await this.redisSet(redisKey, null);

        const seriesTime = series.scheduled_time;
        if (seriesTime) {
            await command.reply(
                `**${properLeague} League ${properMode} is already scheduled for ${this.momentToString(
                    moment(seriesTime)
                )}. Only continue if you wish to reschedule that time.**`
            );
        }

        const confirmationMessage = await command.reply(
            `Please confirm your proposed time: ${this.momentToString(datetime)}.`
        );

        // Set up confirmation reaction listener
        let isConfirmed = false;
        const confirmationCollector = new MultiMessageCollectorHelper(command);

        const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            switch (reaction.emoji.name) {
                case Unicode.CHECKMARK_GREEN:
                    isConfirmed = true;
                    return [CollectorHelperExitStatus.SUCCESS];
                case Unicode.REJECT:
                    reaction.message.edit(`${command.author}, Confirmation cancelled. Please propose a new time.`);
                    reaction.message.reactions.removeAll();
                    return [CollectorHelperExitStatus.SUCCESS];
                default:
                    return [CollectorHelperExitStatus.WAIT];
            }
        };

        // Only let proposer confirm the time
        const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

        // Add collector to message
        confirmationCollector.add(
            confirmationFunc,
            {
                collectorType: CollectorType.REACTION,
                collectorTarget: confirmationMessage,
                timeout: CONFIRMATION_TIMEOUT_SECONDS * 1000,
                filter: filterFunc,
            },
            {
                resetTimerOnWait: true,
            }
        );

        // Set up approval flow
        const approvalLogic = async () => {
            confirmationMessage.delete();

            const channelRoles = command.guild?.roles.cache;
            if (!channelRoles) throw new Error(`Could not get roles from channel with id ${channelId}`);
            const { homeRole, awayRole } = this.getTeamRoles(command, fixture, channelRoles);

            // Who to ping?
            const didHomePropose = this.doesUserHaveRole(command.author, homeRole, channelRoles);
            const didAwayPropose = this.doesUserHaveRole(command.author, awayRole, channelRoles);
            const didNeitherTeamPropose = !didHomePropose && !didAwayPropose;

            const needHomeApproval = didAwayPropose || didNeitherTeamPropose;
            const needAwayApproval = didHomePropose || didNeitherTeamPropose;

            const pingString = `${needHomeApproval ? homeRole : ""}${needHomeApproval && needAwayApproval ? " " : ""}${
                needAwayApproval ? awayRole : ""
            }`;

            // Create and send approval message/embed
            const approvalEmbed = new MessageEmbed()
                .setColor(await this.BrandingService.getColorByLeague(league))
                .setThumbnail(await this.BrandingService.getLeagueBadge(league))
                .setTitle(`${Unicode.QUESTION} Approve Series Scheduling ${Unicode.QUESTION}`)
                .setDescription(
                    `${pingString}, ${command.author} has proposed a series time for ${properLeague} League ${properMode}.\nPlease review the proposal below and approve within 5 minutes.`
                )
                .addField("League", properLeague, true)
                .addField("Gamemode", properMode, true)
                .addField("Series Time", this.momentToString(datetime))
                .setFooter(
                    `${await this.BrandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US", {
                        timeZone: "America/New_York",
                    })}`
                );
            const approvalMessage = await command.channel.send(pingString, approvalEmbed);

            // Store values in Redis needed for !scheduleApprove
            const value = new RedisValue(
                datetime.toISOString(),
                approvalMessage.id,
                needHomeApproval,
                needAwayApproval
            );
            await this.redisSet(redisKey, value);

            // Keep track of if scheduling is approved
            let isApproved = false;

            // Set up reaction collector
            const approvalCollector = new MultiMessageCollectorHelper(command);
            const approvalFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
                switch (reaction.emoji.name) {
                    case Unicode.CHECKMARK_GREEN: {
                        const users = Array.from(reaction.users.cache.values());

                        let hasHomeApproved = false;
                        let hasAwayApproved = false;
                        users.forEach(user => {
                            hasHomeApproved ||= this.doesUserHaveRole(user, homeRole, channelRoles);
                            hasAwayApproved ||= this.doesUserHaveRole(user, awayRole, channelRoles);
                        });
                        isApproved = (hasHomeApproved || !needHomeApproval) && (hasAwayApproved || !needAwayApproval);

                        if (isApproved) return [CollectorHelperExitStatus.SUCCESS];
                        else return [CollectorHelperExitStatus.WAIT];
                    }
                    case Unicode.REJECT: {
                        const user = reaction.users.cache.find(user => !user.bot);
                        const rejectEmbed = new MessageEmbed()
                            .setColor(await this.BrandingService.getColorByLeague(league))
                            .setThumbnail(await this.BrandingService.getLeagueBadge(league))
                            .setTitle(`${Unicode.REJECT} Series Scheduling Rejected ${Unicode.REJECT}`)
                            .setDescription(
                                `${user} has rejected the ${properLeague} League ${properMode} series time proposed by ${command.author}.`
                            )
                            .addField("League", properLeague, true)
                            .addField("Gamemode", properMode, true)
                            .addField("Proposed Time", this.momentToString(datetime))
                            .setFooter(
                                `${await this.BrandingService.getRandomFooter()} · ${new Date().toLocaleString(
                                    "en-US",
                                    { timeZone: "America/New_York" }
                                )}`
                            );
                        approvalMessage.edit(rejectEmbed);
                        approvalMessage.reactions.removeAll();

                        await this.redisDel(redisKey);

                        return [CollectorHelperExitStatus.DIE];
                    }
                    default:
                        return [CollectorHelperExitStatus.WAIT];
                }
            };

            // Add collector to message
            approvalCollector.add(
                approvalFunc,
                {
                    collectorType: CollectorType.REACTION,
                    collectorTarget: approvalMessage,
                    timeout: APPROVAL_TIMEOUT_MINUTES * 1000 * 60,
                },
                {
                    resetTimerOnWait: true,
                }
            );

            // When collector times out or match time is approved
            approvalCollector.finally(async () => {
                if (isApproved) {
                    await this.handleApproval(
                        command,
                        approvalMessage,
                        league,
                        mode,
                        datetime,
                        fixture,
                        homeRole,
                        awayRole
                    );
                } else if (await this.redisGet(redisKey)) {
                    approvalMessage.reactions.removeAll();
                    approvalEmbed.setDescription(
                        `${pingString}, ${command.author} has proposed a series time for ${properLeague} League ${properMode}. Please use the \`${command.prefix}scheduleApprove\` command when you're ready to approve, or use \`${command.prefix}scheduleReject\` if you'd like to reject the proposed time. For help, use \`${command.prefix}help <command>\`.`
                    );
                    approvalMessage.edit(approvalEmbed);
                }
            });

            // Add approval/rejection reactions
            approvalMessage.react(Unicode.CHECKMARK_GREEN);
            approvalMessage.react(Unicode.REJECT);

            approvalCollector.start();
        };

        // When user confirms or confirmation collector times out
        confirmationCollector.finally(async () => {
            if (isConfirmed) {
                await approvalLogic();
            } else {
                confirmationMessage.edit(
                    `${command.author}, Sorry, confirmation was cancelled or timed out. Please propose your date/time again.`
                );
                confirmationMessage.reactions.removeAll();
                this.redisDel(redisKey);
            }
        });

        // Add confirmation reaction
        confirmationMessage.react(Unicode.CHECKMARK_GREEN);
        confirmationMessage.react(Unicode.REJECT);

        confirmationCollector.start();
    }

    @Command("scheduleApprove :league :mode :datetime")
    @Infos({
        authTier: AuthenticationTier.CAPTAIN,
        description: "Approve a proposed series time",
        documentation: {
            verboseDescription: `Approve a proposed series time for a given league/mode combination. Using this command is required when the reactions on the "Approve Series Scheduling" embed time out (after ${APPROVAL_TIMEOUT_MINUTES} minutes)`,
            args: {
                league: "The league for which to approve the proposed time",
                mode: "The mode for which to approve the proposed time",
                datetime: "The date/time that you are agreeing to schedule the series for",
            },
        },
    })
    @Guard(RequestContextGuard, RateLimitGuard("scheduleApprove", 3), AuthenticationGuard(AuthenticationTier.CAPTAIN))
    @MLECommand()
    async scheduleApprove(command: CommandMessage): Promise<void> {
        const channelId = command.channel.id;
        const fixture = await this.findFixtureFromChannelId(channelId);
        if (!fixture) throw new Error(`Could not find fixture for channel id ${channelId}`);

        const parsedCommand = await this.parseCommandAndValidate(command, fixture, "scheduleApprove");
        if (!parsedCommand) return;
        const { league, mode, datetime } = parsedCommand;

        const properLeague = await this.BrandingService.toProperCase(league);
        const properMode = await this.BrandingService.toProperCase(mode);

        const redisKey = new RedisKey(league, mode, channelId);

        const channelRoles = command.guild?.roles.cache;
        if (!channelRoles) throw new Error(`Could not get roles from channel with id ${channelId}`);
        const { homeRole, awayRole } = this.getTeamRoles(command, fixture, channelRoles);

        const redisValue = await this.redisGet(redisKey);
        if (!redisValue) {
            command.reply(
                `A series time has not been proposed for ${properLeague} League ${properMode} yet. Use the \`${command.prefix}schedule\` command to propose a series time.`
            );
            return;
        }

        const { proposedDatetimeStr, approvalMessageId, needHomeApproval, needAwayApproval } = redisValue;
        const proposedDatetime = moment(proposedDatetimeStr);

        // Get author's team
        const isAuthorHome = this.doesUserHaveRole(command.author, homeRole, channelRoles);
        const isAuthorAway = this.doesUserHaveRole(command.author, awayRole, channelRoles);

        if (!isAuthorHome && !isAuthorAway) {
            await command.reply("Sorry, you cannot approve this schedule because you are on neither of the teams.");
            return;
        }

        if ((isAuthorHome && !needHomeApproval) || (isAuthorAway && !needAwayApproval)) {
            await command.reply(
                "Sorry, you can't approve this series time. Either your team originally proposed the time, or your team has already approved it."
            );
            return;
        }

        const isApproved = (isAuthorHome || !needHomeApproval) && (isAuthorAway || !needAwayApproval);

        // Handle edge case where we require approvals from both teams
        if (!isApproved) {
            if (isAuthorAway) {
                this.redisSet(redisKey, {
                    ...redisValue,
                    needAwayApproval: false,
                });
                await command.reply(`${awayRole} have approved. Awaiting approval from ${homeRole}.`);
            } else if (isAuthorHome) {
                this.redisSet(redisKey, {
                    ...redisValue,
                    needHomeApproval: false,
                });
                await command.reply(`${homeRole} have approved. Awaiting approval from ${awayRole}.`);
            }
            return;
        }

        // If approved datetime doesn't match proposed datetime
        if (!datetime.isSame(proposedDatetime)) {
            await command.reply(
                `Oops! Input date/time (${this.momentToString(
                    datetime
                )}), does not match proposed date/time (${this.momentToString(proposedDatetime)}).`
            );
            return;
        }

        // Handle approval
        const approvalMessage = await command.channel.messages.fetch(approvalMessageId);
        await this.handleApproval(command, approvalMessage, league, mode, datetime, fixture, homeRole, awayRole);

        return;
    }

    @Command("scheduleReject :league :mode")
    @Infos({
        authTier: AuthenticationTier.CAPTAIN,
        description: "Reject a proposed series time",
        documentation: {
            verboseDescription: `Reject a proposed series time for a given league/mode combination. Using this command is required when the reactions on the "Approve Series Scheduling" embed time out (after ${APPROVAL_TIMEOUT_MINUTES} minutes)`,
            args: {
                league: "The league for which to reject the proposed time",
                mode: "The mode for which to reject the proposed time",
            },
        },
    })
    @Guard(RequestContextGuard, RateLimitGuard("scheduleReject", 3), AuthenticationGuard(AuthenticationTier.CAPTAIN))
    @MLECommand()
    async scheduleReject(command: CommandMessage): Promise<void> {
        const channelId = command.channel.id;
        const fixture = await this.findFixtureFromChannelId(channelId);
        if (!fixture) throw new Error(`Could not find fixture for channel id ${channelId}`);

        const { league, mode } = command.args;

        if (!league) {
            await command.reply(
                `League is missing, please use format \`${command.prefix}scheduleReject [league] [mode]\``
            );
            return undefined;
        }
        if (!mode) {
            await command.reply(
                `Mode is missing, please use format \`${command.prefix}scheduleReject [league] [mode]\``
            );
            return undefined;
        }

        // Parse league
        const leagueEnum: League = this.LeagueService.resolveLeague(league.toString());
        if (leagueEnum === League.UNKNOWN) {
            await command.reply(`Unknown league \`${league}\``);
            return undefined;
        }

        // Parse mode
        let modeEnum: Mode;
        try {
            modeEnum = this.ModeService.resolveMode(mode.toString());
        } catch (error) {
            await command.reply(`Unknown mode \`${mode}\``);
            return undefined;
        }
        if (!(modeEnum === Mode.STANDARD || modeEnum === Mode.DOUBLES)) {
            await command.reply(
                `Sorry, I can't reject a series time for ${await this.BrandingService.toProperCase(
                    modeEnum
                )}. Please use Standard or Doubles modes.`
            );
            return undefined;
        }

        const properLeague = await this.BrandingService.toProperCase(leagueEnum);
        const properMode = await this.BrandingService.toProperCase(modeEnum);

        const redisKey = new RedisKey(leagueEnum, modeEnum, command.channel.id);
        const redisValue = await this.redisGet(redisKey);
        if (!redisValue) {
            command.reply(
                `A series time has not been proposed for ${properLeague} League ${properMode} yet. Use the \`${command.prefix}schedule\` command to propose a series time.`
            );
            return;
        }

        const { proposedDatetimeStr, approvalMessageId } = redisValue;
        const proposedDatetime = moment(proposedDatetimeStr);

        const channelRoles = command.guild?.roles.cache;
        if (!channelRoles) throw new Error(`Could not get roles from channel with id ${channelId}`);
        const { homeRole, awayRole } = this.getTeamRoles(command, fixture, channelRoles);

        this.redisDel(redisKey);

        const approvalMessage = await command.channel.messages.fetch(approvalMessageId);
        const rejectEmbed = new MessageEmbed()
            .setColor(await this.BrandingService.getColorByLeague(leagueEnum))
            .setThumbnail(await this.BrandingService.getLeagueBadge(leagueEnum))
            .setTitle(`${Unicode.REJECT} Series Scheduling Rejected ${Unicode.REJECT}`)
            .setDescription(
                `${command.author} has rejected the ${properLeague} League ${properMode} series time proposed by ${command.author}.`
            )
            .addField("League", properLeague, true)
            .addField("Gamemode", properMode, true)
            .addField("Proposed Time", this.momentToString(proposedDatetime))
            .setFooter(
                `${await this.BrandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US", {
                    timeZone: "America/New_York",
                })}`
            );
        approvalMessage.edit(rejectEmbed);
        approvalMessage.reactions.removeAll();

        command.channel.send(
            `${homeRole} ${awayRole}, ${
                command.author
            } has rejected the proposed ${properLeague} League ${properMode} series time of ${this.momentToString(
                proposedDatetime
            )}.`
        );
    }
}

interface ParsedCommand {
    league: League;
    mode: Mode;
    datetime: moment.Moment;
}

interface TeamRoles {
    homeRole: Role;
    awayRole: Role;
}

class RedisKey {
    league: League;
    mode: Mode;
    channelId: string;

    constructor(league: League, mode: Mode, channelId: string) {
        this.league = league;
        this.mode = mode;
        this.channelId = channelId;
    }

    toString = (): string => {
        return `${this.league}-${this.mode}-${this.channelId}`;
    };
}

class RedisValue {
    proposedDatetimeStr: string;
    approvalMessageId: string;
    needHomeApproval: boolean;
    needAwayApproval: boolean;

    constructor(
        proposedDatetimeStr: string,
        approvalMessageId: string,
        needHomeApproval: boolean,
        needAwayApproval: boolean
    ) {
        this.proposedDatetimeStr = proposedDatetimeStr;
        this.approvalMessageId = approvalMessageId;
        this.needHomeApproval = needHomeApproval;
        this.needAwayApproval = needAwayApproval;
    }

    toString = (): string => {
        return JSON.stringify(this);
    };

    static fromString = (s: string): RedisValue => {
        return JSON.parse(s);
    };
}
