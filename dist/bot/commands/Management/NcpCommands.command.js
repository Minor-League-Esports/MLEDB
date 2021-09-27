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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NcpCommands = void 0;
const discord_1 = require("@typeit/discord");
const discord_js_1 = require("discord.js");
const inversify_1 = require("inversify");
const moment_1 = __importDefault(require("moment"));
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const EloService_1 = require("../../../services/Elo/EloService");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const MLECommand_1 = require("../../helpers/MLECommand");
let NcpCommands = class NcpCommands {
    /**
     * Mark a given replay as an NCP. This replays Elo nodes will be set to their previous node values, removing the effect that this replay had on any player's elo.
     * Then, a list of affected replays is gathered by tracing connections between the players, replays they have played in, and then replays that those players
     * have played in, etc, etc. All \"connected\" replays have their Elo recalculated chronologically.\nThis action can be reversed by `!unNcpReplay`.
     */
    async ncpReplay(command) {
        const { replayId } = command.args;
        if (!replayId) {
            await command.reply("Missing `replayId`. Please use format `!ncpReplay [replayId] [winningTeam]`.");
            return;
        }
        const replayIdNum = Number.parseInt(replayId);
        if (!replayIdNum) {
            await command.reply("Replay ID must be an integer");
            return;
        }
        const { winningTeam } = command.args;
        if (!winningTeam) {
            await command.reply("Missing `winningTeam`. Please use format `!ncpReplay [replayId] [winningTeam]`.");
            return;
        }
        let winningTeamObj;
        try {
            winningTeamObj = await this.ts.getTeamByName(winningTeam);
        }
        catch (e) {
            await command.reply(`Unknown team \`${winningTeam}\`. Please use format \`!ncpReplay [replayId] [winningTeam]\`.`);
            return;
        }
        const winningTeamStr = winningTeamObj
            ? `with ${winningTeamObj.name} as the winner`
            : "with no winner";
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: `You are about to mark \`replayId=${replayIdNum}\` as an NCP ${winningTeamStr}, updating its elo and the elo of all connected replays. Please confirm.`
            },
            onConfirm: {
                message: `Confirmed. Marking \`replayId=${replayIdNum}\` as an NCP ${winningTeamStr}, processing...`,
                callback: async () => {
                    await command.reply(`Confirmed. Marking \`replayId=${replayIdNum}\` as an NCP ${winningTeamStr}, processing...`);
                    const progressMessage = await command.reply("Processing...");
                    const response = await this.eloService.markReplaysNcp([replayIdNum], true, progressMessage, winningTeamObj);
                    if (response)
                        await command.reply(response);
                }
            },
            onCancel: {
                message: `Cancelled. Please use \`${command.prefix}ncpReplay\` again.`,
                callback: async () => {
                    await command.reply("Confirmation cancelled or timed out, no action taken.");
                }
            },
            onTimeOut: {
                message: `Timed out. Please use \`${command.prefix}ncpReplay\` again.`,
                callback: async () => {
                    await command.reply("Confirmation cancelled or timed out, no action taken.");
                }
            },
        });
    }
    async unNcpReplay(command) {
        const { replayId } = command.args;
        if (!replayId) {
            await command.reply(`Missing \`replayId\`. Please use format \`${command.prefix}unNcpReplay\`.`);
            return;
        }
        const replayIdNum = Number.parseInt(replayId);
        if (!replayIdNum) {
            await command.reply("Replay ID must be an integer");
            return;
        }
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: `You are about to *un-mark* \`replayId=${replayIdNum}\` as an NCP, updating its elo and the elo of all connected replays. Please confirm.`
            },
            onConfirm: {
                message: `Confirmed. *Un-marking* \`replayId=${replayIdNum}\` as an NCP, processing...`,
                callback: async () => {
                    await command.reply(`Confirmed. *Un-marking* \`replayId=${replayIdNum}\` as an NCP, processing...`);
                    const progressMessage = await command.reply("Processing...");
                    const response = await this.eloService.markReplaysNcp([replayIdNum], false, progressMessage);
                    if (response)
                        await command.reply(response);
                }
            },
            onCancel: {
                message: `Cancelled. Please use \`${command.prefix}ncpReplay\` again.`,
                callback: async () => {
                    await command.reply("Confirmation cancelled or timed out, no action taken.");
                }
            },
            onTimeOut: {
                message: `Timed out. Please use \`${command.prefix}ncpReplay\` again.`,
                callback: async () => {
                    await command.reply("Confirmation cancelled or timed out, no action taken.");
                }
            },
        });
    }
    /**
     * Mark a given series as a Full NCP. This removes any effect on Elo from this entire series by marking all replays in this series as NCPs and recalculating the Elo of all connected replays. See `!help ncpReplay` for more info.
     */
    async ncpSeries(command) {
        const { seriesId, numReplays } = command.args;
        if (!seriesId) {
            await command.reply(`\`seriesId\` is missing. Please use format \`${command.prefix}ncpSeries [replayId] [winningTeam] [numReplays]\`.`);
            return;
        }
        const seriesIdNum = Number.parseInt(seriesId);
        if (!seriesIdNum) {
            await command.reply("`seriesId` must be an integer");
            return;
        }
        const { winningTeam } = command.args;
        if (!winningTeam) {
            await command.reply(`\`winningTeam\` is missing. Please use format \`${command.prefix}ncpSeries [replayId] [winningTeam] [numReplays]\`.`);
            return;
        }
        let winningTeamObj;
        try {
            winningTeamObj = await this.ts.getTeamByName(winningTeam);
        }
        catch (e) {
            await command.reply(`Unknown team \`${winningTeam}\`. Please use format \`${command.prefix}ncpSeries [replayId] [winningTeam] [numReplays]\`.`);
            return;
        }
        const winningTeamStr = winningTeamObj
            ? `with ${winningTeamObj.name} as the winner`
            : "with no winner";
        if (!numReplays) {
            await command.reply(`\`numReplays\` is missing. Please use format \`${command.prefix}ncpSeries [replayId] [winningTeam] [numReplays]\`.`);
            return;
        }
        const numReplaysNum = Number.parseInt(numReplays);
        if (!numReplaysNum || numReplaysNum <= 0) {
            await command.reply("`numReplays` must be a positive integer");
            return;
        }
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: `You are about to mark \`seriesId=${seriesIdNum}\` as a Full NCP ${winningTeamStr}, updating its elo and the elo of all connected replays. Please confirm.`
            },
            onConfirm: {
                message: `Confirmed. Marking \`seriesId=${seriesIdNum}\` as Full NCP ${winningTeamStr}, processing...`,
                callback: async () => {
                    await command.reply(`Confirmed. Marking \`seriesId=${seriesIdNum}\` as Full NCP ${winningTeamStr}, processing...`);
                    const progressMessage = await command.reply("Processing...");
                    const response = await this.eloService.markSeriesNcp(seriesIdNum, true, progressMessage, EloService_1.SeriesType.Fixture, winningTeamObj, numReplaysNum);
                    if (response)
                        await command.reply(response);
                }
            },
            onCancel: {
                message: `Cancelled. Please use \`${command.prefix}ncpSeries\` again.`,
                callback: async () => {
                    await command.reply("Confirmation cancelled or timed out, no action taken.");
                }
            },
            onTimeOut: {
                message: `Timed out. Please use \`${command.prefix}ncpSeries\` again.`,
                callback: async () => {
                    await command.reply("Confirmation cancelled or timed out, no action taken.");
                }
            },
        });
    }
    /**
     * Un-mark a given series as a Full NCP. This restores the Elo effects of this series by un-marking all replays in this series as NCPs and recalculating the Elo of all connected replays. See `!help unNcpReplay` for more info.
     */
    async unNcpSeries(command) {
        const { seriesId } = command.args;
        if (!seriesId) {
            await command.reply(`Series ID is missing. Please use format \`${command.prefix}unNcpSeries [seriesId]\`.`);
            return;
        }
        const seriesIdNum = Number.parseInt(seriesId);
        if (!seriesIdNum) {
            await command.reply("Replay ID must be an integer");
            return;
        }
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: `You are about to *un-mark* \`seriesId=${seriesIdNum}\` as a Full NCP, updating its elo and the elo of all connected replays. Please confirm.`
            },
            onConfirm: {
                message: `Confirmed. *Un-marking* \`seriesId=${seriesIdNum}\` as Full NCP, processing...`,
                callback: async () => {
                    await command.reply(`Confirmed. **Un-marking** \`seriesId=${seriesIdNum}\` as Full NCP, processing...`);
                    const progressMessage = await command.reply("Processing...");
                    const response = await this.eloService.markSeriesNcp(seriesIdNum, false, progressMessage, EloService_1.SeriesType.Fixture);
                    if (response)
                        await command.reply(response);
                }
            },
            onCancel: {
                message: `Cancelled. Please use \`${command.prefix}unNcpSeries\` again.`,
                callback: async () => {
                    await command.reply("Confirmation cancelled or timed out, no action taken.");
                }
            },
            onTimeOut: {
                message: `Timed out. Please use \`${command.prefix}unNcpSeries\` again.`,
                callback: async () => {
                    await command.reply("Confirmation cancelled or timed out, no action taken.");
                }
            },
        });
    }
    /**
     * Mark a given scrim series as a Full NCP. This removes any effect on Elo from this entire series by marking all replays in this series as NCPs and recalculating the Elo of all connected replays. See `!help ncpReplay` for more info.
     */
    async ncpScrim(command) {
        const { seriesId } = command.args;
        if (!seriesId) {
            await command.reply(`\`seriesId\` is missing. Please use format \`${command.prefix}ncpScrim [replayId] [winningTeam] [numReplays]\`.`);
            return;
        }
        const seriesIdNum = Number.parseInt(seriesId);
        if (!seriesIdNum) {
            await command.reply("`seriesId` must be an integer");
            return;
        }
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: `You are about to mark \`seriesId=${seriesIdNum}\` (scrim) as a Full NCP, updating its elo and the elo of all connected replays. Please confirm.`
            },
            onConfirm: {
                message: `Confirmed. Marking \`seriesId=${seriesIdNum}\` (scrim) as Full NCP, processing...`,
                callback: async () => {
                    await command.reply(`Confirmed. Marking \`seriesId=${seriesIdNum}\` (scrim) as Full NCP, processing...`);
                    const progressMessage = await command.reply("Processing...");
                    const response = await this.eloService.markSeriesNcp(seriesIdNum, true, progressMessage, EloService_1.SeriesType.Scrim);
                    if (response)
                        await command.reply(response);
                }
            },
            onCancel: {
                message: `Cancelled. Please use \`${command.prefix}ncpScrim\` again.`,
                callback: async () => {
                    await command.reply("Confirmation cancelled or timed out, no action taken.");
                }
            },
            onTimeOut: {
                message: `Timed out. Please use \`${command.prefix}ncpScrim\` again.`,
                callback: async () => {
                    await command.reply("Confirmation cancelled or timed out, no action taken.");
                }
            },
        });
    }
    /**
     * Un-mark a given scrim series as a Full NCP. This restores the Elo effects of this series by un-marking all replays in this series as NCPs and recalculating the Elo of all connected replays. See `!help unNcpReplay` for more info.
     */
    async unNcpScrim(command) {
        const { seriesId } = command.args;
        if (!seriesId) {
            await command.reply(`Series ID is missing. Please use format \`${command.prefix}unNcpScrim [seriesId]\`.`);
            return;
        }
        const seriesIdNum = Number.parseInt(seriesId);
        if (!seriesIdNum) {
            await command.reply("Replay ID must be an integer");
            return;
        }
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: `You are about to *un-mark* \`seriesId=${seriesIdNum}\` (scrim) as a Full NCP, updating its elo and the elo of all connected replays. Please confirm.`
            },
            onConfirm: {
                message: `Confirmed. *Un-marking* \`seriesId=${seriesIdNum}\` (scrim) as Full NCP, processing...`,
                callback: async () => {
                    await command.reply(`Confirmed. **Un-marking** \`seriesId=${seriesIdNum}\` (scrim) as Full NCP, processing...`);
                    const progressMessage = await command.reply("Processing...");
                    const response = await this.eloService.markSeriesNcp(seriesIdNum, false, progressMessage, EloService_1.SeriesType.Scrim);
                    if (response)
                        await command.reply(response);
                }
            },
            onCancel: {
                message: `Cancelled. Please use \`${command.prefix}unNcpScrim\` again.`,
                callback: async () => {
                    await command.reply("Confirmation cancelled or timed out, no action taken.");
                }
            },
            onTimeOut: {
                message: `Timed out. Please use \`${command.prefix}unNcpScrim\` again.`,
                callback: async () => {
                    await command.reply("Confirmation cancelled or timed out, no action taken.");
                }
            },
        });
    }
    async getConnectedReplays(command) {
        const { replayId } = command.args;
        if (!replayId) {
            await command.reply(`Replay ID is missing. Please use format \`${command.prefix}getConnectedReplays [replayId]\``);
            return;
        }
        const replayIdNum = Number.parseInt(replayId);
        if (!replayIdNum) {
            await command.reply("Replay ID must be an integer");
            return;
        }
        await command.reply(`Finding replays affected by replay ${replayIdNum}...`);
        const replayIds = await this.eloDbService.getConnectedReplayIds([replayIdNum]);
        const now = (0, moment_1.default)(Date.now());
        const nowStr = now.format("YYYYMMDD-HH:mm:ss");
        const attachment = new discord_js_1.MessageAttachment(Buffer.from(replayIds.join("\n"), "utf-8"), `connectedReplays_${replayId}_${nowStr}.txt`);
        if (replayIds.length)
            await command.reply(`Found ${replayIds.length} replays connected to replay ${replayId}`, attachment);
        else
            await command.reply(`Found ${replayIds.length} replays connected to replay ${replayId}`);
    }
    async isReplayNcp(command) {
        var _a;
        const { replayId } = command.args;
        if (!replayId) {
            await command.reply(`Replay ID is missing. Please use format \`${command.prefix}isReplayNcp [replayId]\``);
            return;
        }
        const replayIdNum = Number.parseInt(replayId);
        if (!replayIdNum) {
            await command.reply("Replay ID must be an integer");
            return;
        }
        const replay = await this.srs.getSeriesReplayById(replayId);
        const winningTeamName = typeof replay.winningTeam === "string" ? replay.winningTeam : (_a = replay.winningTeam) === null || _a === void 0 ? void 0 : _a.name;
        const dummyStr = replay.isDummy ? " is a **dummy replay** and is" : "";
        await command.reply(`Replay \`${replayId}\`${dummyStr} is marked as \`ncp=${replay.ncp}\` with winning team ${winningTeamName}.`);
    }
    async isSeriesNcp(command) {
        const { seriesId } = command.args;
        if (!seriesId) {
            await command.reply(`Series ID is missing. Please use format \`${command.prefix}isSeriesNcp [seriesId]\``);
            return;
        }
        const seriesIdNum = Number.parseInt(seriesId);
        if (!seriesIdNum) {
            await command.reply("Series ID must be an integer");
            return;
        }
        const series = await this.ss.getSeriesById(seriesId, ["fixture.home", "fixture.away"]);
        let outcomeStr;
        if (series.fixture) {
            const homeTeamGamesWon = await this.ss.getGamesWon(seriesId, series.fixture.home);
            const awayTeamGamesWon = await this.ss.getGamesWon(seriesId, series.fixture.away);
            const homeTeamDummies = homeTeamGamesWon.dummy;
            const homeTeamNonDummies = homeTeamGamesWon.nonDummy;
            const awayTeamDummies = awayTeamGamesWon.dummy;
            const awayTeamNonDummies = awayTeamGamesWon.nonDummy;
            const showDummies = homeTeamGamesWon.dummy || awayTeamGamesWon.dummy;
            const homeTeamScoreStr = `${showDummies
                ? `${homeTeamNonDummies} (${homeTeamDummies})`
                : homeTeamNonDummies}`;
            const awayTeamScoreStr = `${showDummies
                ? `(${awayTeamDummies}) ${awayTeamNonDummies}`
                : awayTeamNonDummies}`;
            outcomeStr = `, ${series.fixture.away.name} ${awayTeamScoreStr}-${homeTeamScoreStr} ${series.fixture.home.name}`;
        }
        await command.reply(`Series \`${seriesId}\` is marked as \`fullNcp=${series.fullNcp}\`${outcomeStr !== null && outcomeStr !== void 0 ? outcomeStr : ""}.`);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloService),
    __metadata("design:type", Object)
], NcpCommands.prototype, "eloService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloDbService),
    __metadata("design:type", Object)
], NcpCommands.prototype, "eloDbService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], NcpCommands.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], NcpCommands.prototype, "ts", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SeriesReplayService),
    __metadata("design:type", Object)
], NcpCommands.prototype, "srs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SeriesService),
    __metadata("design:type", Object)
], NcpCommands.prototype, "ss", void 0);
__decorate([
    (0, discord_1.Command)("ncpReplay :replayId :winningTeam"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Mark a given replay as an NCP",
        documentation: {
            verboseDescription: "Mark a given replay as an NCP. Sets the winning team accordingly. Will remove any affect from this replay on player's elos and recursively recalculates the elo of all subsequent replays that had players from this replay or any of their opponents. Can be reversed using `!unNcpReplay`. Check the number of connected replays using `!getConnectedReplays`.",
            args: {
                replayId: "The replay to mark as NCP",
                winningTeam: "The team that \"won\" the NCPed replay"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], NcpCommands.prototype, "ncpReplay", null);
__decorate([
    (0, discord_1.Command)("unNcpReplay :replayId"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Un-mark a given replay as an NCP",
        documentation: {
            verboseDescription: "Un-mark a given replay as an NCP. Resets the winning team according to the score of the replay. Will recursively recalculate the elo of all subsequent replays that had players from this replay or any of their opponents. Check the number of connected replays using `!getConnectedReplays`.",
            args: {
                replayId: "The replay to un-mark as an NCP"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], NcpCommands.prototype, "unNcpReplay", null);
__decorate([
    (0, discord_1.Command)("ncpSeries :seriesId :winningTeam :numReplays"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Mark a given series as a Full NCP",
        documentation: {
            verboseDescription: "Mark a given series as a Full NCP. Also marks each replay in this series as an NCP and sets the winning team and elo accordingly. See `!help ncpReplay` for more info.",
            args: {
                seriesId: "The series to mark as a Full NCP.",
                winningTeam: "The team that \"won\" the NCPed series.",
                numReplays: "The intended number of replays in this series. If the series has less than this number of replays (because of unplayed games, or if the entire series wasn't played), then dummy replays will fill the missing spots. This is to make sure that team records/standings are still calculated correctly. The dummy replays do not affect player's stats because they are NCPs."
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], NcpCommands.prototype, "ncpSeries", null);
__decorate([
    (0, discord_1.Command)("unNcpSeries :seriesId"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Un-mark a given series as a Full NCP",
        documentation: {
            verboseDescription: "Un-mark a given series as a Full NCP. Also un-marks each replay in this series as an NCP and resets the winning team and elo accordingly. See `!help unNcpReplay` for more info.",
            args: {
                seriesId: "The series to un-mark as a Full NCP"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], NcpCommands.prototype, "unNcpSeries", null);
__decorate([
    (0, discord_1.Command)("ncpScrim :seriesId"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Mark a given scrim series as a Full NCP",
        documentation: {
            verboseDescription: "Mark a given scrim series as a Full NCP. Also marks each replay in this series as an NCP and sets the winning team and elo accordingly. See `!help ncpReplay` for more info.",
            args: {
                seriesId: "The scrim series to mark as a Full NCP.",
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], NcpCommands.prototype, "ncpScrim", null);
__decorate([
    (0, discord_1.Command)("unNcpScrim :seriesId"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Un-mark a given scrim series as a Full NCP",
        documentation: {
            verboseDescription: "Un-mark a given scrim series as a Full NCP. Also un-marks each replay in this series as an NCP and resets the winning team and elo accordingly. See `!help unNcpReplay' for more info.",
            args: {
                seriesId: "The scrim series to un-mark as a Full NCP"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], NcpCommands.prototype, "unNcpScrim", null);
__decorate([
    (0, discord_1.Command)("getConnectedReplays :replayId"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Shows a list of replays connected to a given replay by the players that play in them.",
        documentation: {
            verboseDescription: "Given a starting replayId, this command finds all elo nodes connected to said replay, then for the replays associated to those elo nodes, recursively finds more elo nodes and replays until we have visited all elo nodes. A list along the way is creating keeping track of connected replays in chronological order.",
            args: {
                replayId: "The replayId for which to find connected replays."
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], NcpCommands.prototype, "getConnectedReplays", null);
__decorate([
    (0, discord_1.Command)("isReplayNcp :replayId"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Checks if a given replay is marked as an NCP",
        documentation: {
            verboseDescription: "Checks if a given replay is marked as an NCP, and tells you the winning team",
            args: {
                replayId: "The replay to check"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], NcpCommands.prototype, "isReplayNcp", null);
__decorate([
    (0, discord_1.Command)("isSeriesNcp :seriesId"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Checks if a given series is marked as a Full NCP",
        documentation: {
            verboseDescription: "Checks if a given series is marked as a Full NCP, and tells you the result of the series, including any dummy replays in parentheses.",
            args: {
                seriesId: "The series to check"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], NcpCommands.prototype, "isSeriesNcp", null);
NcpCommands = __decorate([
    (0, inversify_1.injectable)()
], NcpCommands);
exports.NcpCommands = NcpCommands;
