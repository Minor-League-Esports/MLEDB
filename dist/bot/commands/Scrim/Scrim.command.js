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
exports.StartScrimCommand = void 0;
const discord_1 = require("@typeit/discord");
const Scrim_1 = require("../../../models/internal/Scrim/Scrim");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const MLECommand_1 = require("../../helpers/MLECommand");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
const CollectorHelpers_1 = require("../../helpers/CollectorHelpers");
const ScrimType_1 = require("../../../models/db/Enums/ScrimType");
const BotPrefixes_1 = require("../../../models/db/Enums/BotPrefixes");
const Emojis_1 = require("../../../models/db/Enums/Emojis");
const Unicode_1 = require("../../../models/db/Enums/Unicode");
class StartScrimCommand {
    async queue(command) {
        var _a, _b, _c, _d, _e, _f;
        const author = command.author;
        if (command.deletable) {
            await command.delete();
        }
        else {
            await command.react(Emojis_1.Emojis.LOADING);
        }
        let player;
        try {
            player = await this.ps.getPlayerByDiscordId(author.id, ["team"]);
        }
        catch (e) {
            await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("You are not a Free Agent or player.", "In order to queue, please apply for Free Agency in <#435916842343727106> and wait for your application to be processed."));
            if (this.discordClient.user) {
                await ((_a = command.reactions.cache.get(Emojis_1.Emojis.LOADING)) === null || _a === void 0 ? void 0 : _a.users.remove(this.discordClient.user.id));
            }
            return;
        }
        let scrim = await this.sms.getScrimBySnowflake(player.discordId);
        // If we find a scrim and it should have timed out, tell the player they'll need to retry this command.
        // If we find a scrim and it has not timed out, tell the player they can't join multiple scrims.
        // If we don't find a scrim, make one.
        if (scrim) {
            if (await this.sis.hasTimedOut(scrim)) {
                await author.send(await this.des.getGenericEmbed("Nobody has submitted replays for your previous scrim.", "It has timed out. Please wait for your Scrim Cancelled DM before attempting to requeue.", scrim.league));
                await this.sis.setCancelReason(scrim, "Your scrim has timed out while waiting for replays.");
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
                return;
            }
            else {
                await author.send(await this.des.getEmbed({
                    title: "You may only join one scrim at a time.",
                    desc: "Here are your current scrim's settings.",
                    league: scrim.league,
                    fields: [await this.ses.getFieldCurrentOptions(scrim)]
                }));
                if (this.discordClient.user) {
                    await ((_b = command.reactions.cache.get(Emojis_1.Emojis.LOADING)) === null || _b === void 0 ? void 0 : _b.users.remove(this.discordClient.user.id));
                }
                return;
            }
        }
        else {
            // Check if no accounts
            const accounts = await this.pas.getPlayerAccountsByMLEID(player.mleid);
            if (!accounts.length) {
                await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("It appears you have not reported any accounts!", `Rocket League is more fun with accounts. Please report your accounts using \`${BotPrefixes_1.BotPrefixes.EMILIO}addaccount\`.`, player.league));
                if (this.discordClient.user) {
                    await ((_c = command.reactions.cache.get(Emojis_1.Emojis.LOADING)) === null || _c === void 0 ? void 0 : _c.users.remove(this.discordClient.user.id));
                }
                return;
            }
            // Check if scrims are not allowed
            if (!(await this.sms.getScrimToggle())) {
                await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("New scrims are not currently allowed to be created.", "Scrims have been toggled off by the developers, please try again later.", player.league));
                if (this.discordClient.user) {
                    await ((_d = command.reactions.cache.get(Emojis_1.Emojis.LOADING)) === null || _d === void 0 ? void 0 : _d.users.remove(this.discordClient.user.id));
                }
                return;
            }
            // Check if player is queue banned
            if (await this.sms.isQueueBanned(player.discordId)) {
                const reason = await this.sms.getQueueBanReason(player.discordId);
                const expirationDate = await this.sms.getQueueBanExpirationDate(player.discordId);
                await this.dhs.safeDm(command.author, await this.des.getGenericEmbed("You are currently banned from joining queues.", `\`Reason :\` ${reason}\n\`Expires:\` ${(_e = (expirationDate === null || expirationDate === void 0 ? void 0 : expirationDate.toLocaleString()) + " UTC") !== null && _e !== void 0 ? _e : "*date not found*"}.`, player.league));
                if (this.discordClient.user) {
                    await ((_f = command.reactions.cache.get(Emojis_1.Emojis.LOADING)) === null || _f === void 0 ? void 0 : _f.users.remove(this.discordClient.user.id));
                }
                return;
            }
            // Make a new scrim
            scrim = new Scrim_1.ScrimInternal(player);
            scrim.id = await this.sms.getScrimCount();
            const settings = await this.sms.getScrimSettings(player.discordId);
            if (settings) {
                await this.sis.applySettings(scrim, settings);
            }
            await this.sss.start(scrim);
        }
    }
    async queueReplays(command) {
        const author = command.author;
        if (command.deletable) {
            await command.delete();
        }
        const player = await this.ps.getPlayerByDiscordId(command.author.id, true);
        const scrim = await this.sms.getScrimBySnowflake(player.discordId);
        if (!scrim) {
            await author.send("You are not queued.");
            return;
        }
        switch (scrim.state) {
            case ScrimState_1.ScrimState.AWAITING_REPLAYS:
                break;
            case ScrimState_1.ScrimState.CHECK_REPLAYS:
            case ScrimState_1.ScrimState.COLLECT_REPLAYS:
            case ScrimState_1.ScrimState.CONFIRM_REPLAYS:
                await author.send(await this.des.getGenericEmbed("Somebody is already submitting replays for this your scrim.", undefined, scrim.league));
                return;
            case ScrimState_1.ScrimState.PULL_REPLAYS:
                await author.send(await this.des.getGenericEmbed("Replays for your scrim are currently being processed.", undefined, scrim.league));
                return;
            default:
                await author.send(await this.des.getGenericEmbed("Your scrim is not ready for replays yet.", undefined, scrim.league));
                return;
        }
        await this.sss.queueJob(scrim, ScrimState_1.ScrimState.COLLECT_REPLAYS);
        const replayMessage = await author.send(await this.des.getGenericEmbed("Please post your replays.", `As you post replays, a few reactions will show you my progress.
Once I have reacted with ${Unicode_1.Unicode.CHECKMARK_GREEN} to all replays, please say \`continue\`.
You can say \`cancel\` at any time to stop this collection process.

<a:loading:${Emojis_1.Emojis.LOADING}> --> I have seen this replay and am trying to download it.

${Unicode_1.Unicode.RED_X} --> I hit an error downloading, please re-post this replay.

${Unicode_1.Unicode.CHECKMARK_GREEN} --> I have successfully downloaded this replay.`, scrim.league));
        await this.sis.setReplayMessage(scrim, replayMessage);
        await this.sis.setSubmitter(scrim, player);
        const uploadDatas = [];
        const expectedScrimNum = await this.sis.getNumReplays(scrim);
        await new CollectorHelpers_1.MultiMessageCollectorHelper(replayMessage)
            .add(async (message) => {
            var _a;
            if (message.content === "cancel") {
                return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
            }
            if (message.content === "continue") {
                // set the number of games, and verify it based on ScrimType
                const count = uploadDatas.length;
                await this.sis.setExpectedReplayCount(scrim, count);
                switch (scrim.scrimType) {
                    case ScrimType_1.ScrimType.ROUND_ROBIN:
                        if (count !== scrim.numGames) {
                            scrim.resetReplaysReason = `Your scrim requires ${count} replays.\nPlease run the \`!qr\` command again.`;
                            return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                        }
                        break;
                    case ScrimType_1.ScrimType.BEST_OF:
                        if (count < Math.ceil(scrim.numGames / 2) || count > scrim.numGames) {
                            scrim.resetReplaysReason = `${count} is not from ${Math.ceil(scrim.numGames / 2)} to ${scrim.numGames}.\nPlease run the \`!qr\` command again.`;
                            return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                        }
                        break;
                }
                await author.send(await this.des.getGenericEmbed("Please wait.", "I am now attempting to send the replays to Ballchasing and generate series data. This may take some time.\n\n**Fun Fact:** This step can become much faster if you use Bakkesmod with Ballchasing auto-upload!\n[See here for more details.](https://ballchasing.com/doc/faq#upload)", scrim.league));
                await this.sis.pushReplayUploadResponses(scrim, uploadDatas.map(ud => ud.ballchasing));
                scrim.replayFilesCollected = uploadDatas.length;
                return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS];
            }
            /**
             * if not CONTINUE or CANCEL, check for replays
             */
            // make sure we don't have too many replays
            if (uploadDatas.length === scrim.numGames) {
                return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT, "You have reached the maximum amount of replays allotted for this submission. Please say `continue`"];
            }
            if (message.attachments.size && uploadDatas.length < expectedScrimNum) {
                const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                for (const attachment of message.attachments.values()) {
                    const isReplay = (_a = attachment.name) === null || _a === void 0 ? void 0 : _a.endsWith(".replay");
                    if (!isReplay) {
                        return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT, "That does not appear to be a valid replay file."];
                    }
                    if (attachment && attachment.name) {
                        // LOADING so the player knows we caught the replay
                        await message.react(Emojis_1.Emojis.LOADING);
                        // try to upload the replay 
                        // if we succeed, push it to the array, remove the LOADING reaction and add a CHECKMARK
                        // if we fail, remove the LOADING reaction and add a RED X
                        // NOT AWAITED because we can let this run while collecting more messages
                        // all that matters is the player says "continue" after we've reacted correctly to everything
                        this.rfs.uploadReplayFile(attachment.url, directory, attachment.name, attachment.size)
                            .then(async (ud) => {
                            var _a;
                            if (this.discordClient.user) {
                                await ((_a = message.reactions.cache.get(Emojis_1.Emojis.LOADING)) === null || _a === void 0 ? void 0 : _a.users.remove(this.discordClient.user.id));
                            }
                            await message.react(Unicode_1.Unicode.CHECKMARK_GREEN);
                            uploadDatas.push(ud);
                        })
                            .catch(async (e) => {
                            var _a;
                            await this.ls.reportException(e, "Error while attempting to download replays from Discord");
                            if (this.discordClient.user) {
                                await ((_a = message.reactions.cache.get(Emojis_1.Emojis.LOADING)) === null || _a === void 0 ? void 0 : _a.users.remove(this.discordClient.user.id));
                            }
                            await message.react(Unicode_1.Unicode.RED_X);
                        });
                    }
                    return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT];
                }
            }
            return [CollectorHelpers_1.CollectorHelperExitStatus.FAIL, "Please attach a valid replay file."];
        }, {
            timeout: 90000,
            filter: (arg0) => {
                return !arg0.author.bot && arg0.author.id === author.id;
            }
        })
            .finally(async () => {
            await this.sss.queueJob(scrim, ScrimState_1.ScrimState.PULL_REPLAYS);
        })
            .onFail(async () => {
            await this.sss.queueJob(scrim, ScrimState_1.ScrimState.RESET_REPLAYS);
        })
            .start();
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], StartScrimCommand.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], StartScrimCommand.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimEmbedService),
    __metadata("design:type", Object)
], StartScrimCommand.prototype, "ses", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimManagerService),
    __metadata("design:type", Object)
], StartScrimCommand.prototype, "sms", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], StartScrimCommand.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], StartScrimCommand.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], StartScrimCommand.prototype, "ps", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerAccountService),
    __metadata("design:type", Object)
], StartScrimCommand.prototype, "pas", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ReplayFileService),
    __metadata("design:type", Object)
], StartScrimCommand.prototype, "rfs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], StartScrimCommand.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], StartScrimCommand.prototype, "ls", void 0);
__decorate([
    (0, discord_1.Command)("q"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.PLAYER), (0, RateLimitGuard_1.RateLimitGuard)("queueScrim", 30)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.PLAYER,
        description: "Create a new scrim and join it",
        documentation: {
            verboseDescription: "Create a new scrim, configure it to your preference, and open it for others to join. Once enough players have joined, you will be DMed lobby info and teams for your scrim."
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], StartScrimCommand.prototype, "queue", null);
__decorate([
    (0, discord_1.Command)("qr"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, RateLimitGuard_1.RateLimitGuard)("qr", 10), (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.PLAYER)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.PLAYER,
        description: "Submit replays for a completed scrim",
        documentation: {
            verboseDescription: "Submit replays once you have completed a competitive scrim. Statistics will be extracted from the scrim and used to update your MLELO and scrim points, which affects eligibility."
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], StartScrimCommand.prototype, "queueReplays", null);
exports.StartScrimCommand = StartScrimCommand;
