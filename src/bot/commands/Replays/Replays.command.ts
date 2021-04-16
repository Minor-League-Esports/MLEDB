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
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {Mode} from "../../../models/db/Enums/Mode";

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
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;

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
        const botMessage = await command.reply(embed);
        const collector = new MultiMessageCollectorHelper(command);
        let mode:Mode;
        let league: League;
        collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {
            if(message.deletable){
                await message.delete();
            }
            if (this.leagueService.resolveLeague(message.content) != League.UNKNOWN) {
                league = this.leagueService.resolveLeague(message.content);
                //`You are submitting replays for ${await this.brandingService.toProperCase(response.toString())} League
                await botMessage.edit(await this.des.getGenericEmbed(`You are submitting replays for ${await this.brandingService.toProperCase(league.toString())} League. Which game mode are you submitting replays for? 2 for Doubles, 3 for Standard`));
                collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {
                    if(message.deletable){
                        await message.delete();
                    }
                    switch(message.content){
                        case "2":
                            mode = Mode.DOUBLES;
                            await botMessage.edit(await this.des.getGenericEmbed(`You are submitting replays for ${await this.brandingService.toProperCase(league.toString())} League, Doubles`));
                            return [CollectorHelperExitStatus.SUCCESS];
                        case "3":
                            mode = Mode.STANDARD;
                            await botMessage.edit(await this.des.getGenericEmbed(`You are submitting replays for ${await this.brandingService.toProperCase(league.toString())} League, Standard`));
                            return [CollectorHelperExitStatus.SUCCESS];
                        default:
                            await botMessage.edit(await this.des.getGenericEmbed("This is not a valid mode. Please reply with a valid game mode."));
                            return [CollectorHelperExitStatus.WAIT];
                    }
                });

                return [CollectorHelperExitStatus.SUCCESS];
            } else {
                await botMessage.edit(await this.des.getGenericEmbed("This is not a valid league. Please reply with a Valid League"));
                return [CollectorHelperExitStatus.WAIT];
            }
        });

        collector.finally(async () => {

            const replays: SeriesReplay[] = await this.replayUploadService.upload(command, true);
            const embed = await this.des.getGenericEmbed("No replays submitted. Shutting down the process. Please try again.");

            if (replays.length == 0) {
                await command.reply(embed);
            } else {
                try {//if this is an existing fixture
                    const fixture = await this.fixtureService.getFixtureByChannelID(command.channel.id, true);
                    const series = fixture.series.getItems().find(s => s.league === league && s.mode === mode);
                    if (series) {
                        const embed = await this.des.getGenericEmbed("Generating Report Card. Please check your DMs to verify the results");
                        const confirmEmbed = await command.reply(embed);
                        const seriesId = series.id;
                        await series.replays.loadItems();
                        //call confirmation.
                        const reportCard = await this.reportCardsService.getConfirmationSummary(replays);
                        await this.dhs.safeDm(command.author,reportCard);
                        await this.dhs.getQuickConfirmation(command.author,{
                            init: {message: await this.des.getGenericEmbed("Confirm the above report card for your submitted series.")},
                            onConfirm : {message: await this.des.getGenericEmbed("Stats have been confirmed. Saving series."), callback: async () => {
                                //check if replays exist if not no worries, but thank them and carry on.
                                replays.forEach(r => r.series = series);
                                try{
                                    await this.orm.em.persistAndFlush(replays);
                                    await ReportCardQueue.queue.add(seriesId.toString(), {seriesId});
                                    await confirmEmbed.edit(await this.des.getGenericEmbed("Replays Submitted and Posted Successfully."));
                                }catch (e) {
                                    await confirmEmbed.edit(await this.des.getGenericEmbed("Replays saved. These report card has already been posted for this series")); //lol no it hasn't but it works
                                    return;
                                }
                            }},
                            onCancel : {message: await this.des.getGenericEmbed("Replay submission cancelled. Please Resubmit in the correct channel.")},
                            onTimeOut: {message: await this.des.getGenericEmbed("Confirmation timed out. Please retry submission in the correct channel.")},
                            timeout: 1000 * 60 * 5
                        });
                        return;
                    } else {
                        const embed = await this.des.getGenericEmbed(`You do not have a ${await this.brandingService.toProperCase(league.toString())} League please try again.`);
                        await botMessage.edit(embed);
                        return;
                    }
                } catch (e) {
                    await this.dls.error(`${e}`, "Replays were not saved to db");
                    const embed = await this.des.getGenericEmbed("This is not a scheduling channel.");
                    await botMessage.edit(embed);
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
            await command.reply(`Series by id ${command.args["seriesId"]} not found.`);
        }
    }
}