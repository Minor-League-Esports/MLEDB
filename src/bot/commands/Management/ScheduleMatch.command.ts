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
import { MessageEmbed, MessageReaction } from "discord.js";
import { IBrandingService } from "../../../services/Branding/BrandingService";
import { IModeService } from "../../../services/Mode/ModeService";
import moment from "moment";
import "moment-timezone";
import { CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType, MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers";
import {Redis} from "ioredis";
import { Mode } from "../../../models/db/Enums/Mode";

interface ParsedCommand {
    league: League;
    mode: Mode;
    datetime: moment.Moment;
}

export abstract class ScheduleMatchCommand {
    @lazyInject(TYPES.AuthenticationService) AuthenticationService: IAuthenticationService;
    @lazyInject(TYPES.Redis) Redis: Redis;
    @lazyInject(TYPES.BrandingService) BrandingService: IBrandingService;
    @lazyInject(TYPES.FixtureService) FixtureService: IFixtureService;
    @lazyInject(TYPES.LeagueService) LeagueService: ILeagueService;
    @lazyInject(TYPES.ModeService) ModeService: IModeService;
    @lazyInject(TYPES.Chrono) chrono: Chrono;

    parseCommand = async (command: CommandMessage): Promise<ParsedCommand | undefined> => {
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

        return {
            league: leagueEnum,
            mode: modeEnum,
            datetime: datetime
        };
    };

    momentToString = (m: moment.Moment): string => {
        return m.tz("America/New_York").format("dddd, MMM Do, h:mma z");
    };

    generateRedisKey = (leagueEnum: League, mode: Mode, channelId: string): string => {
        return `${leagueEnum}-${mode}-${channelId}`;
    };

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
        const fixtures = await this.FixtureService.getFixtures({ channelId }, true);
        if (fixtures.length > 1) {
            const fixtureIds = fixtures.map(f => f.id);
            throw new Error(`Multiple fixtures found with matching 'channelId' when scheduling (ids: [${fixtureIds}], channelId: ${channelId})`);
        }
        const fixture = fixtures[0];

        const parsedCommand = await this.parseCommand(command);
        if (!parsedCommand) return;
        const {league, mode, datetime} = parsedCommand;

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

        // Get team roles
        const channelRoles = command.guild?.roles.cache;
        if (!channelRoles) throw new Error(`No roles found in channel ${command.channel.id}`);
        const homeRole = channelRoles.find(role => role.name === fixture.home.name);
        if (!homeRole) throw new Error(`Couldn't find Home team role in channel ${command.channel.id}`);
        const awayRole = channelRoles.find(role => role.name === fixture.away.name);
        if (!awayRole) throw new Error(`Couldn't find Away team role in channel ${command.channel.id}`);

        // Send embed
        const confirmationEmbed = new MessageEmbed()
            .setColor(await this.BrandingService.getColorByLeague(league))
            .setThumbnail(await this.BrandingService.getLeagueBadge(league))
            .setTitle(`${this.BrandingService.toProperCase(league)} League Match`)
            .addField("Home", homeRole)
            .addField("Away", awayRole)
            .addField("Gamemode", this.BrandingService.toProperCase(mode))
            .addField("Match Time", this.momentToString(datetime))
            .setDescription("React with ✅ within 5 minutes to approve the match time.")
            .setFooter(`${await this.BrandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US",{timeZone:"America/New_York"})}`);

        const message = await command.channel.send(`${homeRole} ${awayRole}`, confirmationEmbed);

        // Keep track of if scheduling is approved
        let isApproved = false;

        // Set up reaction collector
        const collector = new MultiMessageCollectorHelper(command);
        const approvalFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            if (reaction.emoji.name !== "✅") return [CollectorHelperExitStatus.WAIT];

            const users = Array.from(reaction.users.cache.values());
            
            let hasHomeApproved = false;
            let hasAwayApproved = false;

            users.forEach(user => {
                const userRoles = channelRoles.filter(role => role.members.has(user.id));
                
                hasHomeApproved ||= userRoles.keyArray().includes(homeRole.id);
                hasAwayApproved ||= userRoles.keyArray().includes(awayRole.id);
                
                isApproved = hasHomeApproved && hasAwayApproved;
            });

            if (isApproved) return [CollectorHelperExitStatus.SUCCESS];
            else return [CollectorHelperExitStatus.WAIT];
        };

        // Add collector to message
        collector.add(approvalFunc, {
            collectorType: CollectorType.REACTION,
            collectorTarget: message,
            // timeout: 5 * 60 * 1000 // 5 minutes
            timeout: 10 * 1000 // 10 seconds
        }, {
            resetTimerOnWait: true
        });

        // When collector times out, ...
        collector.finally(async () => {
            if (isApproved) {
                confirmationEmbed.setDescription("Match time successfully scheduled.");
            } else {
                confirmationEmbed.setDescription("Scheduling approval reaction timed out. Please use `!scheduleApprove .....`");
                this.Redis.set(this.generateRedisKey(league, mode, channelId), datetime.toISOString());
            }
            message.reactions.removeAll();
            message.edit(confirmationEmbed);
        });

        // Add approval reaction
        message.react("✅");

        collector.start();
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

        const parsedCommand = await this.parseCommand(command);
        if (!parsedCommand) return;
        const {league, mode, datetime} = parsedCommand;

        const redisKey = this.generateRedisKey(league, mode, channelId);

        const redisValue = await this.Redis.get(redisKey);
        if (!redisValue) {
            await command.reply(`No date/time has been proposed yet for ${await this.BrandingService.toProperCase(league)} League ${await this.BrandingService.toProperCase(mode)}.\nUse \`!schedule [league] [mode] [date/time]\` to schedule a time.`);
            return;
        }

        const redisDatetime = moment(redisValue);
        
        if (datetime.isSame(redisDatetime)) {
            await command.reply(`Match time confirmed: ${this.momentToString(datetime)}`);
            this.Redis.del(redisKey);
            return;
        } else {
            await command.reply(`Oops! Input date/time (${this.momentToString(datetime)}), does not match proposed date/time (${this.momentToString(redisDatetime)}).`);
            return;
        }
    }
}
