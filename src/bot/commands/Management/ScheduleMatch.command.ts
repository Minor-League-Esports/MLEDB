import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import { IFixtureService } from "../../../services/Fixture/FixtureService";
import { ILeagueService } from "../../../services/League/LeagueService";
import { League } from "../../../models/db/Enums/League";
import {Chrono} from "chrono-node";
import { Collection, MessageEmbed, MessageReaction, Role, User } from "discord.js";
import { IBrandingService } from "../../../services/Branding/BrandingService";
import { IModeService } from "../../../services/Mode/ModeService";
import moment from "moment";
import "moment-timezone";
import { CollectorFilterFunction, CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType, MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers";
import {Redis} from "ioredis";
import { Mode } from "../../../models/db/Enums/Mode";
import { Fixture } from "../../../models/db/Fixture/Fixture.type";

interface ParsedCommand {
    league: League;
    mode: Mode;
    datetime: moment.Moment;
}

interface TeamRoles {
    homeRole: Role;
    awayRole: Role;
}

export abstract class ScheduleMatchCommand {
    @lazyInject(TYPES.AuthenticationService) AuthenticationService: IAuthenticationService;
    @lazyInject(TYPES.Redis) Redis: Redis;
    @lazyInject(TYPES.BrandingService) BrandingService: IBrandingService;
    @lazyInject(TYPES.FixtureService) FixtureService: IFixtureService;
    @lazyInject(TYPES.LeagueService) LeagueService: ILeagueService;
    @lazyInject(TYPES.ModeService) ModeService: IModeService;
    @lazyInject(TYPES.Chrono) chrono: Chrono;

    findFixtureFromChannelId = async (channelId: string): Promise<Fixture> => {
        const fixtures = await this.FixtureService.getFixtures({ channelId }, true);
        if (fixtures.length > 1) {
            const fixtureIds = fixtures.map(f => f.id);
            throw new Error(`Multiple fixtures found with matching 'channelId' when scheduling (ids: [${fixtureIds}], channelId: ${channelId})`);
        }
        return fixtures[0];
    }

    parseCommandAndValidate = async (command: CommandMessage, fixture: Fixture): Promise<ParsedCommand | undefined> => {
        const {league, mode} = command.args;

        if (!league) {
            await command.reply("League is missing, please use format `!schedule [league] [mode] [date/time]`");
            return undefined;
        }
        if (!mode) {
            await command.reply("Mode is missing, please use format `!schedule [league] [mode] [date/time]`");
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

        // Parse datetime manually because DiscordTS doesn't support spaces in arguments
        const tokens = command.commandContent.split(" ");
        const datetimeString = tokens.slice(3, tokens.length).join(" ");

        const datetime = moment(this.chrono.parseDate(datetimeString, new Date(), {forwardDate: true}));
        if (!datetime) {
            await command.reply(`Unable to parse date/time \`${datetimeString}\``);
            return undefined;
        }

        // Check if submitted time is within match time bounds
        const start = moment(fixture.match.from);
        const end = moment(fixture.match.to);

        if (datetime.isBefore(start)) {
            await command.reply(`Input date/time (${this.momentToString(datetime)}) cannot occur before the match period starts (${this.momentToString(start)})`);
            return;
        }
        else if (datetime.isAfter(end)) {
            await command.reply(`Input date/time (${this.momentToString(datetime)}) cannot occur after the match period ends (${this.momentToString(end)})`);
            return;
        }

        return {
            league: leagueEnum,
            mode: modeEnum,
            datetime: datetime
        };
    };

    momentToString = (m: moment.Moment): string => {
        return m.tz("America/New_York").format("dddd, MMM Do, h:mma z");
    };

    generateRedisKey = (leagueEnum: League, mode: Mode, channelId: string, item: string): string => {
        return `${leagueEnum}-${mode}-${channelId}-${item}`;
    };

    doesUserHaveRole = (user: User, role: Role, channelRoles: Collection<string, Role>): boolean => {
        const userRoles = channelRoles.filter(role => role.members.has(user.id));
        return userRoles.keyArray().includes(role.id);
    }

    getTeamRoles = (command: CommandMessage, fixture: Fixture, channelRoles: Collection<string, Role>): TeamRoles => {
        if (!channelRoles) throw new Error(`No roles found in channel ${command.channel.id}`);
        const homeRole = channelRoles.find(role => role.name === fixture.home.name);
        if (!homeRole) throw new Error(`Couldn't find Home team role in channel ${command.channel.id}`);
        const awayRole = channelRoles.find(role => role.name === fixture.away.name);
        if (!awayRole) throw new Error(`Couldn't find Away team role in channel ${command.channel.id}`);

        return {homeRole, awayRole};
    }

    @Command("schedule :league :mode :datetime")
    @Infos({
        authTier:AuthenticationTier.CAPTAIN,
        description:"Schedule a Match",
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.CAPTAIN)
    )
    @MLECommand()
    async schedule(command: CommandMessage): Promise<void> {
        const channelId = command.channel.id;
        const fixture = await this.findFixtureFromChannelId(channelId);

        const parsedCommand = await this.parseCommandAndValidate(command, fixture);
        if (!parsedCommand) return;
        const {league, mode, datetime} = parsedCommand;

        const confirmationMessage = await command.reply(`Please confirm your proposed time: ${this.momentToString(datetime)}.`);

        // Set up confirmation reaction listener
        let isConfirmed = false;
        const confirmationCollector = new MultiMessageCollectorHelper(command);

        const confirmationFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            switch (reaction.emoji.name) {
                case "✅":
                    isConfirmed = true;
                    return [CollectorHelperExitStatus.SUCCESS];
                case "🚫":
                    reaction.message.edit(`${command.author}, Confirmation cancelled. Please propose a new time.`);
                    reaction.message.reactions.removeAll();
                    return [CollectorHelperExitStatus.DIE];
                default:
                    return [CollectorHelperExitStatus.WAIT];
            }
        };
        const filterFunc: CollectorFilterFunction = (message, user) => user.id === command.author.id;

        // Add collector to message
        confirmationCollector.add(confirmationFunc, {
            collectorType: CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: 30 * 1000, // 30 seconds
            filter: filterFunc
        }, {
            resetTimerOnWait: true
        });

        // Set up approval flow
        const approvalLogic = async () => {
            confirmationMessage.delete();

            const channelRoles = command.guild?.roles.cache;
            if (!channelRoles) throw new Error(`Could not get roles from channel with id ${channelId}`);
            const {homeRole, awayRole} = this.getTeamRoles(command, fixture, channelRoles);

            // Who to ping?
            const didHomePropose = this.doesUserHaveRole(command.author, homeRole, channelRoles);
            const didAwayPropose = this.doesUserHaveRole(command.author, awayRole, channelRoles);
            const didNeitherTeamPropose = (!didHomePropose && !didAwayPropose);
            
            const needHomeApproval = didAwayPropose || didNeitherTeamPropose;
            const needAwayApproval = didHomePropose || didNeitherTeamPropose;
            
            const pingString = `${needHomeApproval ? homeRole : ""}${needHomeApproval && needAwayApproval ? " " : ""}${needAwayApproval ? awayRole : ""}`;

            // Create and send approval message/embed
            const approvalEmbed = new MessageEmbed()
                .setColor(await this.BrandingService.getColorByLeague(league))
                .setThumbnail(await this.BrandingService.getLeagueBadge(league))
                .setTitle("Approve Match Scheduling")
                .setDescription(`${pingString}, ${command.author} has proposed a match time for ${await this.BrandingService.toProperCase(league)} League ${await this.BrandingService.toProperCase(mode)}.\nPlease review the proposal below and approve within 5 minutes.`)
                .addField("Gamemode", await this.BrandingService.toProperCase(mode))
                .addField("Match Time", this.momentToString(datetime))
                .setFooter(`${await this.BrandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US",{timeZone:"America/New_York"})}`);
            const approvalMessage = await command.channel.send(pingString, approvalEmbed);

            // Set value in Redis for approval using !scheduleApprove
            this.Redis.set(this.generateRedisKey(league, mode, channelId, "approvalMessage"), approvalMessage.id);
            this.Redis.set(this.generateRedisKey(league, mode, channelId, "datetime"), datetime.toISOString());

            // Keep track of if scheduling is approved
            let isApproved = false;

            // Set up reaction collector
            const approvalCollector = new MultiMessageCollectorHelper(command);
            const approvalFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
                if (reaction.emoji.name !== "✅") return [CollectorHelperExitStatus.WAIT];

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
            };

            // Add collector to message
            approvalCollector.add(approvalFunc, {
                collectorType: CollectorType.REACTION,
                collectorTarget: approvalMessage,
                timeout: 5 * 60 * 1000 // 5 minutes
                // timeout: 10 * 1000 // 10 seconds
            }, {
                resetTimerOnWait: true
            });

            // When collector times out or match time is approved
            approvalCollector.finally(async () => {
                if (isApproved) {
                    approvalMessage.reactions.removeAll();
                    const editedApprovalEmbed = new MessageEmbed()
                        .setColor(await this.BrandingService.getColorByLeague(league))
                        .setThumbnail(await this.BrandingService.getLeagueBadge(league))
                        .setTitle("Approve Match Scheduling")
                        .setDescription("Match time approved.")
                        .addField("Gamemode", await this.BrandingService.toProperCase(mode))
                        .addField("Match Time", this.momentToString(datetime))
                        .setFooter(`${await this.BrandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US",{timeZone:"America/New_York"})}`);
                    approvalMessage.edit(editedApprovalEmbed);    

                    // TODO maybe instead of sending another message here, we edit the very top message in the channel that has all the match times?
                    // But also I would still like it to ping both teams when a schedule is confirmed...
                    const approvedEmbed = new MessageEmbed()
                        .setColor(await this.BrandingService.getColorByLeague(league))
                        .setThumbnail(await this.BrandingService.getLeagueBadge(league))
                        .setTitle(`${await this.BrandingService.toProperCase(league)} League Match Confirmed`)
                        .setDescription("Match time confirmed. To change this time, please...") // TODO do they change a submitted/approved time?
                        .addField("Match", `Match ${fixture.match.matchNumber}`)
                        .addField("Home", homeRole, true)
                        .addField("Away", awayRole, true)
                        .addField("Gamemode", await this.BrandingService.toProperCase(mode), true)
                        .addField("Match Time", this.momentToString(datetime))
                        .setFooter(`${await this.BrandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US",{timeZone:"America/New_York"})}`);
                    await command.channel.send(`${homeRole} ${awayRole}`, approvedEmbed);
                } else {
                    approvalEmbed.setDescription(`${pingString}, ${command.author} has proposed a match time. Please use the command \`!scheduleApprove [league] [mode] [datetime]\` when you're ready to approve.`);
                }
            });

            // Add approval reaction
            approvalMessage.react("✅");

            approvalCollector.start();
        };

        // When user confirms or confirmation collector times out
        confirmationCollector.finally(async () => {
            if (isConfirmed) {
                await approvalLogic();
            } else {
                confirmationMessage.edit(`${command.author}, Sorry, confirmation timed out. Please propose your date/time again.`);
                confirmationMessage.reactions.removeAll();
            }
        });

        // Add confirmation reaction
        confirmationMessage.react("✅");
        confirmationMessage.react("🚫");

        confirmationCollector.start();
    }

    @Command("scheduleApprove :league :mode :datetime")
    @Infos({
        authTier:AuthenticationTier.CAPTAIN,
        description:"Approve a proposed match time",
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.CAPTAIN)
    )
    @MLECommand()
    async scheduleApprove(command: CommandMessage): Promise<void> {
        const channelId = command.channel.id;
        const fixture = await this.findFixtureFromChannelId(channelId);

        const parsedCommand = await this.parseCommandAndValidate(command, fixture);
        if (!parsedCommand) return;
        const {league, mode, datetime} = parsedCommand;

        const channelRoles = command.guild?.roles.cache;
        if (!channelRoles) throw new Error(`Could not get roles from channel with id ${channelId}`);
        const {homeRole, awayRole} = this.getTeamRoles(command, fixture, channelRoles);

        const datetimeRedisKey = this.generateRedisKey(league, mode, channelId, "datetime");
        const approvalMessageRedisKey = this.generateRedisKey(league, mode, channelId, "approvalMessage");

        // Get proposed datetime from Redis
        const redisDatetimeOrNull = await this.Redis.get(datetimeRedisKey);
        if (!redisDatetimeOrNull) {
            await command.reply(`No date/time has been proposed yet for ${await this.BrandingService.toProperCase(league)} League ${await this.BrandingService.toProperCase(mode)}.\nUse \`!schedule [league] [mode] [date/time]\` to propose a time.`);
            return;
        }
        const redisDatetime = moment(redisDatetimeOrNull);
        
        // Get approvalMessage id from Redis
        const redisApprovalMessageOrNull = await this.Redis.get(approvalMessageRedisKey);

        if (datetime.isSame(redisDatetime)) {
            if (redisApprovalMessageOrNull) {
                const approvalMessage = await command.channel.messages.fetch(redisApprovalMessageOrNull);
                approvalMessage.reactions.removeAll();
                const editedApprovalEmbed = new MessageEmbed()
                    .setColor(await this.BrandingService.getColorByLeague(league))
                    .setThumbnail(await this.BrandingService.getLeagueBadge(league))
                    .setTitle("Approve Match Scheduling")
                    .setDescription("Match time approved.")
                    .addField("Gamemode", await this.BrandingService.toProperCase(mode))
                    .addField("Match Time", this.momentToString(datetime))
                    .setFooter(`${await this.BrandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US",{timeZone:"America/New_York"})}`);
                approvalMessage.edit(editedApprovalEmbed);    
            }

            // TODO maybe instead of sending another message here, we edit the very top message in the channel that has all the match times?
            // But also I would still like it to ping both teams when a schedule is confirmed...
            const approvedEmbed = new MessageEmbed()
                .setColor(await this.BrandingService.getColorByLeague(league))
                .setThumbnail(await this.BrandingService.getLeagueBadge(league))
                .setTitle(`${await this.BrandingService.toProperCase(league)} League Match Confirmed`)
                .setDescription("Match time confirmed. To change this time, please...") // TODO do they change a submitted/approved time?
                .addField("Match", `Match ${fixture.match.matchNumber}`)
                .addField("Home", homeRole, true)
                .addField("Away", awayRole, true)
                .addField("Gamemode", await this.BrandingService.toProperCase(mode), true)
                .addField("Match Time", this.momentToString(datetime))
                .setFooter(`${await this.BrandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US",{timeZone:"America/New_York"})}`);
            await command.channel.send(`${homeRole} ${awayRole}`, approvedEmbed);

            this.Redis.del(datetimeRedisKey);
            this.Redis.del(approvalMessageRedisKey);
            return;
        } else {
            await command.reply(`Oops! Input date/time (${this.momentToString(datetime)}), does not match proposed date/time (${this.momentToString(redisDatetime)}).`);
            return;
        }
    }
}
