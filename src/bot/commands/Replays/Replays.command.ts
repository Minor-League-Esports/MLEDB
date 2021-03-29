import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {IFileStorageService} from "../../../services/FileStorage/FileStorageService";
import {IBallchasingService} from "../../../services/Ballchasing/BallchasingService";
import {IStreamService} from "../../../services/Stream/StreamService";
import {IReplayFileService} from "../../../services/ReplayFile/ReplayFileService";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {MLECommand} from "../../helpers/MLECommand";
import {IFixtureService} from "../../../services/Fixture/FixtureService";
import {IReplayUploadService} from "../../../services/ReplayUpload/ReplayUploadService";
import {SeriesReplay} from "../../../models/db/SeriesReplay/SeriesReplay.type";
import {MikroORM} from "@mikro-orm/core";
import {ILeagueService} from "../../../services/League/LeagueService";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    MultiMessageCollectorHelper
} from "../../helpers/CollectorHelpers";
import {Message} from "discord.js";
import {League} from "../../../models/db/Enums/League";
import {IBrandingService} from "../../../services/Branding/BrandingService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IDiscordLogService} from "../../../services/DiscordLog/DiscordLogService";
import {ReportCardQueue} from "../../../jobs/ReportCard/ReportCard.Queue";
import {ISeriesService} from "../../../services/Series/SeriesService";
import {IReportCardsService} from "../../../services/ReportCards/ReportCardsService";
import {RequestContextGuard} from "../../guards/RequestContextGuard";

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
    @lazyInject(TYPES.SeriesService) seriesService: ISeriesService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordLogService) dls : IDiscordLogService;

    @Command("submit")
    @Guard(RequestContextGuard,AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF))
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Submit replays to report a match outcome",
        documentation: {
            verboseDescription: "Submit replays to report a match outcome. The match and teams involved will be taken from the channel you use the command in."
        }
    })
    @MLECommand()
    async uploadReplay(command: CommandMessage): Promise<void> {
        //ask for league, take in that league
        const embed = await this.des.getGenericEmbed("Which League are you submitting replays for?");
        await command.reply(embed);
        const collector = new MultiMessageCollectorHelper(command);
        let response = "";
        collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {
            if (this.leagueService.resolveLeague(message.content) != League.UNKNOWN) {
                response = this.leagueService.resolveLeague(message.content);
                return [CollectorHelperExitStatus.SUCCESS, `You are submitting replays for ${await this.brandingService.toProperCase(response.toString())} League`];
            } else {
                return [CollectorHelperExitStatus.FAIL, "Please enter a valid league"];
            }
        });
        collector.finally(async () => {
            const league = this.leagueService.resolveLeague(response);

            const replays: SeriesReplay[] = await this.replayUploadService.upload(command, true);

            if (replays.length == 0) {
                const embed = await this.des.getGenericEmbed("No replays submitted. Shutting down the process. Please try again.");
                await command.reply(embed);
            } else {
                try {//if this is an existing fixture
                    const fixture = await this.fixtureService.getFixtureByChannelID(command.channel.id, true);
                    const series = fixture.series.getItems().find(s => s.league === league);

                    if (series) {
                        replays.forEach(r => r.series = series);
                        this.orm.em.persistAndFlush(replays);
                        const embed = await this.des.getGenericEmbed("Generating Report Card");
                        await command.reply(embed);
                        const seriesId = series.id;
                        await series.replays.loadItems();
                        //call Report Card Service. React with embeds, once I can do so, then kick off the job.





                        await ReportCardQueue.queue.add(seriesId.toString(), {seriesId});
                        return;
                    } else {
                        const embed = await this.des.getGenericEmbed(`You do not have a ${await this.brandingService.toProperCase(league.toString())} League please try again.`);
                        await command.reply(embed);
                        return;
                    }
                    //TODO: await series.replays.loadItems(), then pass in series to reportCard, parse series for player stats
                } catch (e) {
                    await this.dls.error(`${e}`, "Replays were not saved to db");
                    const embed = await this.des.getGenericEmbed("This is not a scheduling channel.");
                    await command.reply(embed);
                    return;
                }
            }
        });
        collector.start();
    }


    @Command("getreportcard :seriesId")
    @Guard(AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF))
    @Infos({
        authTier: AuthenticationTier.FRANCHISE_STAFF,
        description: "Retrieve a report card via seried Id.",
        documentation: {
            verboseDescription: "Retrieve a report card via series Id."
        }
    })
    @MLECommand()
    async sendReportCard(command: CommandMessage): Promise<void> {
        try {
            const seriesReportCard = await this.reportCardsService.getReportCard(Number(command.args["seriesId"]));
            await command.channel.send(seriesReportCard);
        }
        catch (e) {
            await this.dls.reportException(e, "Error retriving report card by command.");
            command.reply(`Series by id ${command.args["seriesId"]} not found.`);
        }
    }
}