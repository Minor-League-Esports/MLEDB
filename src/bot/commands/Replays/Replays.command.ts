import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {IFileStorageService} from "../../../services/FileStorage/FileStorageService";
import {IBallchasingService} from "../../../services/Ballchasing/BallchasingService";
import {IStreamService} from "../../../services/Stream/StreamService";
import {IReplayFileService} from "../../../services/ReplayFile/ReplayFileService";
import {Client, Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {MLECommand} from "../../helpers/MLECommand";
import {IFixtureService} from "../../../services/Fixture/FixtureService";
import {IReplayUploadService} from "../../../services/ReplayUpload/ReplayUploadService";
import {SeriesReplay} from "../../../models/db/SeriesReplay/SeriesReplay.type";
import {MikroORM} from "@mikro-orm/core";
import {ILeagueService} from "../../../services/League/LeagueService";
import {League} from "../../../models/db/Enums/League";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {ILogService} from "../../../services/Log/LogService";
import {ReportCardQueue} from "../../../jobs/ReportCard/ReportCard.Queue";
import {ISeriesService} from "../../../services/Series/SeriesService";
import {IReportCardsService} from "../../../services/ReportCards/ReportCardsService";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {Mode} from "../../../models/db/Enums/Mode";
import {IModeService} from "../../../services/Mode/ModeService";
import {IEloService} from "../../../services/Elo/EloService";
import {IEligibilityService} from "../../../services/Eligibility/EligibilityService";
import {IEloDbService} from "../../../services/Elo/EloDbService";
import {ITeamRoleUsageService} from "../../../services/TeamRoleUsage/TeamRoleUsageService";
import {Player} from "../../../models/db/Player/Player.type";
import {Color} from "../../../models/db/Enums/Color";
import {Unicode} from "../../../models/db/Enums/Unicode";
import {IChannelMapService} from "../../../services/ChannelMap/ChannelMapService";
import {ChannelType} from "../../../models/db/Enums/ChannelType";
import {MessageEmbed, TextChannel} from "discord.js";

interface ParsedCommand {
    league: League;
    mode: Mode;
}

export abstract class ReplayUploadCommand {
    @lazyInject(TYPES.FileStorageService) fileStorageService: IFileStorageService;
    @lazyInject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @lazyInject(TYPES.StreamService) streamService: IStreamService;
    @lazyInject(TYPES.ReplayFileService) replayFileService: IReplayFileService;
    @lazyInject(TYPES.FixtureService) fixtureService: IFixtureService;
    @lazyInject(TYPES.ReplayUploadService) replayUploadService: IReplayUploadService
    @lazyInject(TYPES.ReportCardsService) reportCardsService: IReportCardsService;
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.SeriesService) seriesService: ISeriesService; //get scheudled time
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.LeagueService) LeagueService: ILeagueService;
    @lazyInject(TYPES.ModeService) ModeService: IModeService;
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.EligibilityService) es: IEligibilityService;
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.TeamRoleUsageService) trus: ITeamRoleUsageService;
    @lazyInject(TYPES.DiscordClient) client:Client;
    @lazyInject(TYPES.ChannelMapService) channelMapService : IChannelMapService;


    parseCommandAndValidate = async (command: CommandMessage): Promise<ParsedCommand | undefined> => {
        const {league, mode} = command.args;

        if (!league) {
            await command.reply("League is missing, please use format `!submit [league] [mode]`");
            return undefined;
        }
        if (!mode) {
            await command.reply("Mode is missing, please use format `!submit [league] [mode]`");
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
            await command.reply(`Sorry, I can't submit replays for ${await this.brandingService.toProperCase(modeEnum)}. Please schedule a series for Standard or Doubles modes.`);
            return undefined;
        }

        return {league: leagueEnum, mode: modeEnum};

    }


    @Command("submit :league :mode")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.CAPTAIN))
    @Infos({
        authTier: AuthenticationTier.CAPTAIN,
        description: "Submit replays to report a match outcome",
        documentation: {
            verboseDescription: "Submit replays to report a match outcome. The match and teams involved will be taken from the channel you use the command in."

        }
    })
    @MLECommand()
    async uploadReplay(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Discord Replay Submission Disabled!")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("Please visit https://app.sprocket.gg/ to submit match replays!","\u200B");
        await command.reply(embed);
    }


    @Command("getReportCard :seriesId")
    @Guard(AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Retrieve a report card via series ID.",
        documentation: {
            verboseDescription: "Retrieve a report card via series ID."
        }
    })
    @MLECommand()
    async getReportCard(command: CommandMessage): Promise<void> {
        try {
            const seriesReportCard = await this.reportCardsService.getReportCard(Number(command.args["seriesId"]));
            await command.channel.send(seriesReportCard);
        } catch (e) {
            if (!(e instanceof Error)) throw e;
            await this.ls.reportException(e, "Error retriving report card by command.");
            await command.reply(`Series by id ${command.args["seriesId"]} not found.`);
        }
    }

    @Command("clearSubmissionState :seriesId")
    @Guard(RequestContextGuard,AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "reset redis submission for a series by internal series Id",
        documentation: {
            verboseDescription: "reset redis state for replay submission in the event we are stuck somewhere because adi missed something"
        }
    })
    @MLECommand()
    async clearSubmissionState(command: CommandMessage):Promise<void> {
        const seriesId = command.args["seriesId"];
        if(await this.replayUploadService.deleteKey(Number.parseInt(seriesId))){
            command.react(Unicode.CHECKMARK_GREEN);
        }else{
            command.reply("This key does not exist in a submission state");
        }
    }
}
