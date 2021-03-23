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


export abstract class ReplayUploadCommand {
    @lazyInject(TYPES.FileStorageService) fileStorageService: IFileStorageService;
    @lazyInject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @lazyInject(TYPES.StreamService) streamService: IStreamService;
    @lazyInject(TYPES.ReplayFileService) replayFileService: IReplayFileService;
    @lazyInject(TYPES.FixtureService) fixtureService: IFixtureService;
    @lazyInject(TYPES.ReplayUploadService) replayUploadService: IReplayUploadService
    @lazyInject(TYPES.LeagueService) leagueService: ILeagueService;
    @lazyInject(TYPES.BrandingService) brandingService: IBrandingService;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    @Command("submit")
    @Guard(AuthenticationGuard(AuthenticationTier.FRANCHISE_STAFF))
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
        await command.reply("Which league are you submitting replays for?");
        const collector = new MultiMessageCollectorHelper(command);
        let response = "";
        collector.add(async (message: Message): Promise<CollectorHelperFunctionOutput> => {
            if (this.leagueService.resolveLeague(message.content) != League.UNKNOWN) {
                response = message.content;
                return [CollectorHelperExitStatus.SUCCESS, `You are submitting replays for ${await this.brandingService.toProperCase(message.content)} League`];
            } else {
                return [CollectorHelperExitStatus.FAIL, "Please enter a valid league"];
            }
        });
        collector.finally(async () => {
            const league = this.leagueService.resolveLeague(response);

            const replays: SeriesReplay[] = await this.replayUploadService.upload(command);

            //TODO: HEY CHECK TO MAKE SURE THE MF SHIT WORKS BY PASSING SOME SHIT INTO UPLOAD , IS THAT IF STATEMENT NECCESARY BELOW? IDK MAN. LETS ROLL OUT.

            if (replays.length == 0) {
                await command.reply("No replays submitted. Shutting down the process. Please try again.");
            } else {
                try {//if this is an existing fixture
                    const fixture = await this.fixtureService.getFixtureByChannelID(command.channel.id, true);
                    const series = fixture.series.getItems().find(s => s.league === league);

                    if (series) {
                        replays.forEach(r => r.series = series);
                        this.orm.em.persistAndFlush(replays);
                        await command.reply("Replay data has been saved to the database for this fixture");
                    } else {
                        await command.reply(`You do not have a ${JSON.stringify(league)} League please try again.`);
                        return;
                    }
                    //TODO: await series.replays.loadItems(), then pass in series to reportCard, parse series for player stats
                } catch (e) {
                    console.log(e);
                    await command.reply("This is not a scheduling channel.");
                }
            }
        });
        collector.start();
    }


}