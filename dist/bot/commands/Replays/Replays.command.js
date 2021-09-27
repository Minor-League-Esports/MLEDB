"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReplayUploadCommand = void 0;
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const discord_1 = require("@typeit/discord");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const MLECommand_1 = require("../../helpers/MLECommand");
const core_1 = require("@mikro-orm/core");
const League_1 = require("../../../models/db/Enums/League");
const ReportCard_Queue_1 = require("../../../jobs/ReportCard/ReportCard.Queue");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const Mode_1 = require("../../../models/db/Enums/Mode");
const Color_1 = require("../../../models/db/Enums/Color");
const Unicode_1 = require("../../../models/db/Enums/Unicode");
const ChannelType_1 = require("../../../models/db/Enums/ChannelType");
class ReplayUploadCommand {
    constructor() {
        this.parseCommandAndValidate = async (command) => {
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
            const leagueEnum = this.LeagueService.resolveLeague(league.toString());
            if (leagueEnum === League_1.League.UNKNOWN) {
                await command.reply(`Unknown league \`${league}\``);
                return undefined;
            }
            // Parse mode
            let modeEnum;
            try {
                modeEnum = this.ModeService.resolveMode(mode.toString());
            }
            catch (error) {
                await command.reply(`Unknown mode \`${mode}\``);
                return undefined;
            }
            if (!(modeEnum === Mode_1.Mode.STANDARD || modeEnum === Mode_1.Mode.DOUBLES)) {
                await command.reply(`Sorry, I can't submit replays for ${await this.brandingService.toProperCase(modeEnum)}. Please schedule a series for Standard or Doubles modes.`);
                return undefined;
            }
            return { league: leagueEnum, mode: modeEnum };
        };
    }
    async uploadReplay(command) {
        //all validation steps
        const loChannelId = await this.channelMapService.getChannelIdByType(ChannelType_1.ChannelType.LO_NOTIFS);
        const loChannel = await this.client.channels.fetch(loChannelId);
        const fixtureChannel = await this.fixtureService.getFixtureByChannelID(command.channel.id, ["series"]);
        if (!fixtureChannel) { //check this is a valid fixture
            const embed = await this.des.getGenericEmbed("You cannot upload replays here as this is not a scheduling channel.");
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
            const embed = await this.des.getGenericEmbed(`You do not have a ${await this.brandingService.toProperCase(league.toString())} League please try again.`);
            await command.reply(embed);
            return;
        }
        if (await this.replayUploadService.isUploading(series.id)) {
            const isSubmitting = await this.des.getGenericEmbed("Someone is currently submitting replays for this series. Please wait until they are done to submit your replays.");
            command.reply(isSubmitting);
            return;
        }
        else {
            await this.replayUploadService.setIsUploading(series.id);
        }
        const scheduledTime = await this.seriesService.getScheduledTime(series);
        if (!scheduledTime) {
            await command.reply(await this.des.getGenericEmbed("This series has not been scheduled yet, therefore you may not submit replays for this.", "Please note that your series must have been played at some point after the scheduled time."));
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
        let embed = await this.des.getGenericEmbed(`You are submitting replays for ${await this.brandingService.toProperCase(leagueAndMode.league.toString())} League ${await this.brandingService.toProperCase(leagueAndMode.mode.toString())}`);
        const botMessage = await command.reply(embed);
        let replays;
        try {
            replays = await this.replayUploadService.upload(command, true);
        }
        catch (e) {
            if (!(e instanceof Error))
                throw e;
            if (!e.message) {
                await this.replayUploadService.deleteKey(series.id);
                return;
            }
            const m = e.message.match(/(?:.|\n)+"name": "(.+)"(?:.|\n)+/);
            if (e.message.toString().includes("This player does not exist in our database") && m && m[1]) {
                await command.channel.send(await this.des.getGenericEmbed("Player account not reported. Shutting down process. Please have the player report their account using `lo.addaccount`", `Platform ID: \`${m[1]}\``));
            }
            await this.replayUploadService.deleteKey(series.id);
            await this.ls.reportException(e, "Error with uploading replays.");
            return;
        }
        const ineligiblePlayers = [];
        const players = new Set();
        for (const replay of replays) {
            // if (replay.played.getTime() < (scheduledTime.getTime() - 1000 * 60 * 60 * 3)) { //3hr leeway given.
            //     await command.reply(await this.des.getGenericEmbed("You cannot submit replays that were played before your scheduled series time.",
            //         "One or more of your replays were played before the scheduled time. " +
            //         "Your series must have been played at some point after the scheduled time."));
            //     return;
            // }
            const playersByTeam = this.reportCardsService.getPlayersByTeamFromReplay(replay);
            const allPlayers = [...playersByTeam[Color_1.Color.BLUE], ...playersByTeam[Color_1.Color.ORANGE]];
            allPlayers.forEach(p => players.add(p));
            for (const pcs of replay.playerCoreStats) {
                if (!await this.es.isEligible(pcs.player)) {
                    if (!ineligiblePlayers.includes(pcs.player.name)) {
                        ineligiblePlayers.push(pcs.player.name);
                    }
                }
            }
        }
        if (ineligiblePlayers.length) {
            //reply with all ineligible players.
            await loChannel.send(`<@&649249134326579210>, there were ineligible players in the ${leagueAndMode.league} ${leagueAndMode.mode} for this fixture <#${command.channel.id}>\n` + ineligiblePlayers.join(", "));
            await command.channel.send("There were ineligible players in this series.\n" + ineligiblePlayers.join(", "));
        }
        for (const p of players) {
            if (p.team.name !== fixtureChannel.home.name && p.team.name !== fixtureChannel.away.name) {
                command.channel.send(await this.des.getGenericEmbed("One or more of these replays involves players that are not on either the home or away team.", "Shutting down replay submission. Please try again or notify League Operations."));
                await this.replayUploadService.deleteKey(series.id);
                return;
            }
            if (p.league.toString() != series.league.toString()) {
                await loChannel.send(`<@&649249134326579210>, ${p.name} in ${leagueAndMode.league} ${leagueAndMode.mode} for this fixture <#${command.channel.id}> played in ${leagueAndMode.league} while their current league is ${p.league}`);
            }
        }
        embed = await this.des.getGenericEmbed("No replays submitted. Shutting down the process. Please try again.");
        if (replays.length == 0) {
            await command.reply(embed);
            await this.replayUploadService.deleteKey(series.id);
            return;
        }
        else {
            try {
                const embed = await this.des.getGenericEmbed("Generating Report Card. Please check your DMs to verify the results");
                const confirmEmbed = await command.reply(embed);
                const seriesId = series.id;
                await series.replays.loadItems();
                //call confirmation.
                const reportCard = await this.reportCardsService.getConfirmationSummary(replays);
                await this.dhs.safeDm(command.author, reportCard);
                await this.dhs.getQuickConfirmation(command.author, {
                    init: { message: await this.des.getGenericEmbed("Confirm the above report card for your submitted series.") },
                    onConfirm: {
                        message: await this.des.getGenericEmbed("Replays Submitted Successfully."),
                        loadingMessage: await this.des.getGenericEmbed("Stats have been confirmed. Saving series."),
                        callback: async () => {
                            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                            // @ts-ignore
                            replays.forEach(r => r.series = series.id);
                            try {
                                if (series.replays.getItems().length) {
                                    await confirmEmbed.edit(await this.des.getGenericEmbed("Replays Submitted Successfully. The report card has already been posted for this series")); //lol no it hasn't but it works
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
                                        role: p.role
                                    });
                                }
                                await ReportCard_Queue_1.ReportCardQueue.queue.add(seriesId.toString(), { seriesId });
                                await confirmEmbed.edit(await this.des.getGenericEmbed("Replays submitted and your report card will be posted shortly."));
                                await this.replayUploadService.deleteKey(series.id);
                            }
                            catch (e) {
                                await this.ls.error(`Error Saving Series ID = ${seriesId}`, "ERROR SAVING LEAGUE REPLAY MATCH.");
                                await confirmEmbed.edit(await this.des.getGenericEmbed("There was an error saving replays. Please notify a developer ASAP"));
                                await this.replayUploadService.deleteKey(series.id);
                                return;
                            }
                        }
                    },
                    onCancel: { message: await this.des.getGenericEmbed("Replay submission cancelled. Please retry submission in the correct channel.") },
                    onTimeOut: { message: await this.des.getGenericEmbed("Confirmation timed out. Please retry submission in the correct channel.") },
                    timeout: 1000 * 60 * 5,
                    reactOnConfirm: true
                });
            }
            catch (e) {
                await this.ls.error(`${e}`, "Error while attempting to submit replays.");
                const embed = await this.des.getGenericEmbed("There was an issue with replay submission saving. Please notify a developer.");
                await botMessage.edit(embed);
            }
            finally {
                await this.replayUploadService.deleteKey(series.id);
            }
        }
    }
    async getReportCard(command) {
        try {
            const seriesReportCard = await this.reportCardsService.getReportCard(Number(command.args["seriesId"]));
            await command.channel.send(seriesReportCard);
        }
        catch (e) {
            if (!(e instanceof Error))
                throw e;
            await this.ls.reportException(e, "Error retriving report card by command.");
            await command.reply(`Series by id ${command.args["seriesId"]} not found.`);
        }
    }
    async clearSubmissionState(command) {
        const seriesId = command.args["seriesId"];
        if (await this.replayUploadService.deleteKey(Number.parseInt(seriesId))) {
            command.react(Unicode_1.Unicode.CHECKMARK_GREEN);
        }
        else {
            command.reply("This key does not exist in a submission state");
        }
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FileStorageService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "fileStorageService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BallchasingService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "ballchasingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.StreamService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "streamService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ReplayFileService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "replayFileService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FixtureService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "fixtureService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ReplayUploadService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "replayUploadService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ReportCardsService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "reportCardsService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LeagueService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "leagueService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "brandingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SeriesService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "seriesService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], ReplayUploadCommand.prototype, "orm", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LeagueService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "LeagueService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ModeService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "ModeService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloDbService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "eloDbService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EligibilityService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "es", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "eloService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamRoleUsageService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "trus", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], ReplayUploadCommand.prototype, "client", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ChannelMapService),
    __metadata("design:type", Object)
], ReplayUploadCommand.prototype, "channelMapService", void 0);
__decorate([
    (0, discord_1.Command)("submit :league :mode"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.CAPTAIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.CAPTAIN,
        description: "Submit replays to report a match outcome",
        documentation: {
            verboseDescription: "Submit replays to report a match outcome. The match and teams involved will be taken from the channel you use the command in."
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], ReplayUploadCommand.prototype, "uploadReplay", null);
__decorate([
    (0, discord_1.Command)("getReportCard :seriesId"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Retrieve a report card via series ID.",
        documentation: {
            verboseDescription: "Retrieve a report card via series ID."
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], ReplayUploadCommand.prototype, "getReportCard", null);
__decorate([
    (0, discord_1.Command)("clearSubmissionState :seriesId"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "reset redis submission for a series by internal series Id",
        documentation: {
            verboseDescription: "reset redis state for replay submission in the event we are stuck somewhere because adi missed something"
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], ReplayUploadCommand.prototype, "clearSubmissionState", null);
exports.ReplayUploadCommand = ReplayUploadCommand;
