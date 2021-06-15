import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { IFileStorageService } from "../../../services/FileStorage/FileStorageService";
import { IBallchasingService } from "../../../services/Ballchasing/BallchasingService";
import { IStreamService } from "../../../services/Stream/StreamService";
import { IReplayFileService } from "../../../services/ReplayFile/ReplayFileService";
import { Client, Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { MLECommand } from "../../helpers/MLECommand";
import { IFixtureService } from "../../../services/Fixture/FixtureService";
import { IReplayUploadService } from "../../../services/ReplayUpload/ReplayUploadService";
import { SeriesReplay } from "../../../models/db/SeriesReplay/SeriesReplay.type";
import { MikroORM } from "@mikro-orm/core";
import { ILeagueService } from "../../../services/League/LeagueService";
import { League } from "../../../models/db/Enums/League";
import { IBrandingService } from "../../../services/Branding/BrandingService";
import { IDiscordEmbedService } from "../../../services/DiscordEmbedService/DiscordEmbedService";
import { ILogService } from "../../../services/Log/LogService";
import { ReportCardQueue } from "../../../jobs/ReportCard/ReportCard.Queue";
import { ISeriesService } from "../../../services/Series/SeriesService";
import { IReportCardsService } from "../../../services/ReportCards/ReportCardsService";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";
import { Mode } from "../../../models/db/Enums/Mode";
import { IModeService } from "../../../services/Mode/ModeService";
import { IEloService } from "../../../services/Elo/EloService";
import { IEligibilityService } from "../../../services/Eligibility/EligibilityService";
import { IEloDbService } from "../../../services/Elo/EloDbService";
import { ITeamRoleUsageService } from "../../../services/TeamRoleUsage/TeamRoleUsageService";
import { Player } from "../../../models/db/Player/Player.type";
import { Color } from "../../../models/db/Enums/Color";
import { Unicode } from "../../../models/db/Enums/Unicode";
import { IChannelMapService } from "../../../services/ChannelMap/ChannelMapService";
import { ChannelType } from "../../../models/db/Enums/ChannelType";
import { TextChannel } from "discord.js";

interface ParsedCommand {
    league: League;
    mode: Mode;
}

export abstract class ReplayUploadCommand {
    @lazyInject(TYPES.FileStorageService)
    fileStorageService: IFileStorageService;
    @lazyInject(TYPES.BallchasingService)
    ballchasingService: IBallchasingService;
    @lazyInject(TYPES.StreamService) streamService: IStreamService;
    @lazyInject(TYPES.ReplayFileService) replayFileService: IReplayFileService;
    @lazyInject(TYPES.FixtureService) fixtureService: IFixtureService;
    @lazyInject(TYPES.ReplayUploadService)
    replayUploadService: IReplayUploadService;
    @lazyInject(TYPES.ReportCardsService)
    reportCardsService: IReportCardsService;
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
    @lazyInject(TYPES.DiscordClient) client: Client;
    @lazyInject(TYPES.ChannelMapService) channelMapService: IChannelMapService;

    parseCommandAndValidate = async (command: CommandMessage): Promise<ParsedCommand | undefined> => {
        const { league, mode } = command.args;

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
            await command.reply(
                `Sorry, I can't submit replays for ${await this.brandingService.toProperCase(
                    modeEnum
                )}. Please schedule a series for Standard or Doubles modes.`
            );
            return undefined;
        }

        return { league: leagueEnum, mode: modeEnum };
    };

    @Command("submit :league :mode")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.CAPTAIN))
    @Infos({
        authTier: AuthenticationTier.CAPTAIN,
        description: "Submit replays to report a match outcome",
        documentation: {
            verboseDescription:
                "Submit replays to report a match outcome. The match and teams involved will be taken from the channel you use the command in.",
        },
    })
    @MLECommand()
    async uploadReplay(command: CommandMessage): Promise<void> {
        //all validation steps

        const loChannelId = await this.channelMapService.getChannelIdByType(ChannelType.LO_NOTIFS);
        const loChannel = (await this.client.channels.fetch(loChannelId)) as TextChannel;

        const fixtureChannel = await this.fixtureService.getFixtureByChannelID(command.channel.id, ["series"]);

        if (!fixtureChannel) {
            //check this is a valid fixture
            const embed = await this.des.getGenericEmbed(
                "You cannot upload replays here as this is not a scheduling channel."
            );
            await command.reply(embed);
            return;
        }

        const leagueAndMode = await this.parseCommandAndValidate(command);

        if (!leagueAndMode) {
            return;
        }
        const league = leagueAndMode.league;
        const mode = leagueAndMode.mode;

        const series = fixtureChannel.series.getItems().find(s => s.league === league && s.mode === mode);

        if (!series) {
            await this.ls.error("Series does not exist on fixture", "Issue with getting series on fixture");
            const embed = await this.des.getGenericEmbed(
                `You do not have a ${await this.brandingService.toProperCase(
                    league.toString()
                )} League please try again.`
            );
            await command.reply(embed);
            return;
        }

        if (await this.replayUploadService.isUploading(series.id)) {
            const isSubmitting = await this.des.getGenericEmbed(
                "Someone is currently submitting replays for this series. Please wait until they are done to submit your replays."
            );
            command.reply(isSubmitting);
            return;
        } else {
            await this.replayUploadService.setIsUploading(series.id);
        }

        const scheduledTime = await this.seriesService.getScheduledTime(series);

        if (!scheduledTime) {
            await command.reply(
                await this.des.getGenericEmbed(
                    "This series has not been scheduled yet, therefore you may not submit replays for this.",
                    "Please note that your series must have been played at some point after the scheduled time."
                )
            );
            await this.replayUploadService.deleteKey(series.id);
            return;
        }

        //TODO: All these Date Time Checks that are below that do not function as intended.

        // if (Date.now() < scheduledTime.getTime()) { //check if current time is before scheduled time
        //     await command.reply(await this.des.getGenericEmbed("You cannot submit replays before your scheduled series time.",
        //         "Please note that your series must have been played at some point after the scheduled time."));
        //     return;
        // }

        //replay collection
        let embed = await this.des.getGenericEmbed(
            `You are submitting replays for ${await this.brandingService.toProperCase(
                leagueAndMode.league.toString()
            )} League ${await this.brandingService.toProperCase(leagueAndMode.mode.toString())}`
        );
        const botMessage = await command.reply(embed);

        let replays: SeriesReplay[];

        try {
            replays = await this.replayUploadService.upload(command, true);
        } catch (e) {
            if (!e.message) {
                await this.replayUploadService.deleteKey(series.id);
                return;
            }
            const m = e.message.match(/(?:.|\n)+"name": "(.+)"(?:.|\n)+/);
            if (e.message.toString().includes("This player does not exist in our database") && m && m[1]) {
                await command.channel.send(
                    await this.des.getGenericEmbed(
                        "Player account not reported. Shutting down process. Please have the player report their account using `lo.addaccount`",
                        `Platform ID: \`${m[1]}\``
                    )
                );
            }
            await this.replayUploadService.deleteKey(series.id);
            await this.ls.reportException(e, "Error with uploading replays.");
            return;
        }

        const ineligiblePlayers: string[] = [];

        const players = new Set<Player>();

        for (const replay of replays) {
            // if (replay.played.getTime() < (scheduledTime.getTime() - 1000 * 60 * 60 * 3)) { //3hr leeway given.
            //     await command.reply(await this.des.getGenericEmbed("You cannot submit replays that were played before your scheduled series time.",
            //         "One or more of your replays were played before the scheduled time. " +
            //         "Your series must have been played at some point after the scheduled time."));
            //     return;
            // }
            const playersByTeam = this.reportCardsService.getPlayersByTeamFromReplay(replay);
            const allPlayers = [...playersByTeam[Color.BLUE], ...playersByTeam[Color.ORANGE]];
            allPlayers.forEach(p => players.add(p));

            for (const pcs of replay.playerCoreStats) {
                if (!(await this.es.isEligible(pcs.player))) {
                    if (!ineligiblePlayers.includes(pcs.player.name)) {
                        ineligiblePlayers.push(pcs.player.name);
                    }
                }
            }
        }

        if (ineligiblePlayers.length) {
            //reply with all ineligible players.
            await loChannel.send(
                `<@&649249134326579210>, there were ineligible players in the ${leagueAndMode.league} ${leagueAndMode.mode} for this fixture <#${command.channel.id}>\n` +
                    ineligiblePlayers.join(", ")
            );
            await command.channel.send(
                "There were ineligible players in this series.\n" + ineligiblePlayers.join(", ")
            );
        }

        for (const p of players) {
            if (p.team.name !== fixtureChannel.home.name && p.team.name !== fixtureChannel.away.name) {
                command.channel.send(
                    await this.des.getGenericEmbed(
                        "One or more of these replays involves players that are not on either the home or away team.",
                        "Shutting down replay submission. Please try again or notify League Operations."
                    )
                );
                await this.replayUploadService.deleteKey(series.id);
                return;
            }
            if (p.league.toString() != series.league.toString()) {
                await loChannel.send(
                    `<@&649249134326579210>, ${p.name} in ${leagueAndMode.league} ${leagueAndMode.mode} for this fixture <#${command.channel.id}> played in ${leagueAndMode.league} while their current league is ${p.league}`
                );
            }
        }

        embed = await this.des.getGenericEmbed("No replays submitted. Shutting down the process. Please try again.");

        if (replays.length == 0) {
            await command.reply(embed);
            await this.replayUploadService.deleteKey(series.id);
            return;
        } else {
            try {
                const embed = await this.des.getGenericEmbed(
                    "Generating Report Card. Please check your DMs to verify the results"
                );
                const confirmEmbed = await command.reply(embed);
                const seriesId = series.id;
                await series.replays.loadItems();
                //call confirmation.
                const reportCard = await this.reportCardsService.getConfirmationSummary(replays);
                await this.dhs.safeDm(command.author, reportCard);
                await this.dhs.getQuickConfirmation(command.author, {
                    init: {
                        message: await this.des.getGenericEmbed(
                            "Confirm the above report card for your submitted series."
                        ),
                    },
                    onConfirm: {
                        message: await this.des.getGenericEmbed("Replays Submitted Successfully."),
                        loadingMessage: await this.des.getGenericEmbed("Stats have been confirmed. Saving series."),
                        callback: async () => {
                            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                            // @ts-ignore
                            replays.forEach(r => (r.series = series.id));
                            try {
                                if (series.replays.getItems().length) {
                                    await confirmEmbed.edit(
                                        await this.des.getGenericEmbed(
                                            "Replays Submitted Successfully. The report card has already been posted for this series"
                                        )
                                    ); //lol no it hasn't but it works
                                    await this.replayUploadService.deleteKey(series.id);
                                    return;
                                }
                                await this.orm.em.persistAndFlush(replays);
                                for (const replay of series.replays.getItems()) {
                                    const elos = await this.eloService.calculatePlayerElos(replay.id);
                                    await this.eloDbService.saveEloData(elos);
                                }

                                for (const p of players) {
                                    await this.trus.createTeamRoleUsage({
                                        team: p.team,
                                        league: series.league,
                                        series: series,
                                        role: p.role,
                                    });
                                }

                                await ReportCardQueue.queue.add(seriesId.toString(), {
                                    seriesId,
                                });
                                await confirmEmbed.edit(
                                    await this.des.getGenericEmbed(
                                        "Replays submitted and your report card will be posted shortly."
                                    )
                                );
                                await this.replayUploadService.deleteKey(series.id);
                            } catch (e) {
                                await this.ls.error(
                                    `Error Saving Series ID = ${seriesId}`,
                                    "ERROR SAVING LEAGUE REPLAY MATCH."
                                );
                                await confirmEmbed.edit(
                                    await this.des.getGenericEmbed(
                                        "There was an error saving replays. Please notify a developer ASAP"
                                    )
                                );
                                await this.replayUploadService.deleteKey(series.id);
                                return;
                            }
                        },
                    },
                    onCancel: {
                        message: await this.des.getGenericEmbed(
                            "Replay submission cancelled. Please retry submission in the correct channel."
                        ),
                    },
                    onTimeOut: {
                        message: await this.des.getGenericEmbed(
                            "Confirmation timed out. Please retry submission in the correct channel."
                        ),
                    },
                    timeout: 1000 * 60 * 5,
                    reactOnConfirm: true,
                });
            } catch (e) {
                await this.ls.error(`${e}`, "Error while attempting to submit replays.");
                const embed = await this.des.getGenericEmbed(
                    "There was an issue with replay submission saving. Please notify a developer."
                );
                await botMessage.edit(embed);
            } finally {
                await this.replayUploadService.deleteKey(series.id);
            }
        }
    }

    @Command("getReportCard :seriesId")
    @Guard(AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Retrieve a report card via series ID.",
        documentation: {
            verboseDescription: "Retrieve a report card via series ID.",
        },
    })
    @MLECommand()
    async getReportCard(command: CommandMessage): Promise<void> {
        try {
            const seriesReportCard = await this.reportCardsService.getReportCard(Number(command.args["seriesId"]));
            await command.channel.send(seriesReportCard);
        } catch (e) {
            await this.ls.reportException(e, "Error retriving report card by command.");
            await command.reply(`Series by id ${command.args["seriesId"]} not found.`);
        }
    }

    @Command("clearSubmissionState :seriesId")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "reset redis submission for a series by internal series Id",
        documentation: {
            verboseDescription:
                "reset redis state for replay submission in the event we are stuck somewhere because adi missed something",
        },
    })
    @MLECommand()
    async clearSubmissionState(command: CommandMessage): Promise<void> {
        const seriesId = command.args["seriesId"];
        if (await this.replayUploadService.deleteKey(Number.parseInt(seriesId))) {
            command.react(Unicode.CHECKMARK_GREEN);
        } else {
            command.reply("This key does not exist in a submission state");
        }
    }
}
