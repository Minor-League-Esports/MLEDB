"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    Object.defineProperty(o, k2, { enumerable: true, get: function() { return m[k]; } });
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlayerAccountsCommand = void 0;
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const discord_1 = require("@typeit/discord");
const MLECommand_1 = require("../../helpers/MLECommand");
const core_1 = require("@mikro-orm/core");
const discord_js_1 = require("discord.js");
const superagent = __importStar(require("superagent"));
const CollectorHelpers_1 = require("../../helpers/CollectorHelpers");
const PlayerAccount_inputs_1 = require("../../../models/db/PlayerAccount/PlayerAccount.inputs");
const Platform_1 = require("../../../models/db/Enums/Platform");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const League_1 = require("../../../models/db/Enums/League");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
const Unicode_1 = require("../../../models/db/Enums/Unicode");
const BotPrefixes_1 = require("../../../models/db/Enums/BotPrefixes");
class PlayerAccountsCommand {
    async reportWithReplay(command, embed, embedMessage) {
        // eslint-disable-next-line no-async-promise-executor
        return new Promise(async (resolve) => {
            const author = await this.playerService.getPlayerByDiscordId(command.author.id);
            embed.spliceFields(0, embed.fields.length)
                .setDescription("Please upload a replay on the account you are reporting.\nThis utility will time out in 2 minutes.");
            const collector = new CollectorHelpers_1.MultiMessageCollectorHelper(command);
            let uploadResult;
            await embedMessage.edit(embed);
            collector.add(async (message) => {
                var _a;
                if (message.attachments.size) {
                    const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                    const attachment = message.attachments.array()[0];
                    const isReplay = (_a = attachment.name) === null || _a === void 0 ? void 0 : _a.endsWith(".replay");
                    if (!isReplay) {
                        if (message.deletable) {
                            await message.delete();
                        }
                        await embedMessage.edit(embed.setDescription("That does not appear to be a valid replay file."));
                        return [CollectorHelpers_1.CollectorHelperExitStatus.FAIL];
                    }
                    if (attachment && attachment.name) {
                        await message.react("✅");
                        uploadResult = await this.replayFileService.uploadReplayFile(attachment.url, directory, attachment.name, attachment.size);
                        if (message.deletable) {
                            await message.delete();
                        }
                        if (uploadResult.ballchasing.location) {
                            await embedMessage.edit(embed.setDescription("Thank you, please wait while I process this replay."));
                            return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS];
                        }
                        else {
                            await embedMessage.edit(embed.setDescription("I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"));
                            return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                        }
                    }
                }
                else {
                    await embedMessage.edit(embed.setDescription("Please attach a replay."));
                    return [CollectorHelpers_1.CollectorHelperExitStatus.FAIL];
                }
                await embedMessage.edit(embed.setDescription("***yeet***"));
                return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
            }, {
                collectorTarget: embedMessage,
                timeout: 120000
            }).finally(async () => {
                // if we were successful
                if (uploadResult) {
                    let results;
                    try {
                        results = await this.ballchasingService.getReplayStats(uploadResult.ballchasing.id);
                    }
                    catch (e) {
                        if (!(e instanceof Error))
                            throw e;
                        embed.setTitle("Invalid Replay");
                        embed.setDescription("Please run this command with another replay.");
                        await embedMessage.edit(embed);
                        await this.ls.reportException(e, "Failed to get replay stats for adding an account.");
                        throw e;
                    }
                    if (results && results.hasOwnProperty("blue")
                        && results.hasOwnProperty("orange")) {
                        const players = [];
                        // Trusting the api quite a bit here...
                        players.push(...results.blue.players);
                        players.push(...results.orange.players);
                        embed.setDescription("I found these players in that replay, please respond with the number next to your name, or cancel if none of these are correct.");
                        players.forEach((player, i) => { var _a; return embed.addField((_a = player.name) !== null && _a !== void 0 ? _a : "Unknown Account", `**${i}**`); });
                        collector.add(async (message) => {
                            var _a, _b;
                            if (message.content.match(/^[\d]+$/)) {
                                const index = Number.parseInt(message.content);
                                if (message.deletable) {
                                    await message.delete();
                                }
                                if (players.length <= index) {
                                    return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT, "That number doesn't seem to be on the list, please try again"];
                                }
                                else {
                                    const player = players[index];
                                    if (player.name === undefined) {
                                        return [CollectorHelpers_1.CollectorHelperExitStatus.FAIL, "You cannot select an account that does not have a valid name."];
                                    }
                                    if (player.fov < 110) {
                                        embed.setFooter("You should consider turning up your FOV...");
                                    }
                                    else if (player.car_name !== "Breakout") {
                                        embed.setFooter("You should consider trying the Breakout! Pandas will draft you right away!");
                                    }
                                    else if (results.team_size === "4") {
                                        embed.setFooter("Imagine playing chaos...");
                                    }
                                    const playerAccount = new PlayerAccount_inputs_1.PlayerAccountInput();
                                    const platform = this.platformService.resolvePlatform(player.id.platform);
                                    const baseTrackerLink = "https://rocketleague.tracker.network/rocket-league/profile/";
                                    playerAccount.platform = platform;
                                    playerAccount.player = author.id;
                                    let content = "";
                                    switch (platform) {
                                        case Platform_1.Platform.EPIC: {
                                            content = baseTrackerLink + "epic/" + player.name;
                                            playerAccount.tracker = `[${baseTrackerLink}epic/${player.name}](${baseTrackerLink}epic/${player.name})`;
                                            playerAccount.platformId = player.id.id;
                                            break;
                                        }
                                        case Platform_1.Platform.STEAM: {
                                            content = baseTrackerLink + "steam/" + player.id.id;
                                            playerAccount.tracker = `[${baseTrackerLink}steam/${player.id.id}](${baseTrackerLink}steam/${player.id.id})`;
                                            playerAccount.platformId = player.id.id;
                                            break;
                                        }
                                        case Platform_1.Platform.PS4: {
                                            content = baseTrackerLink + "psn/" + player.name;
                                            playerAccount.tracker = `[${baseTrackerLink}psn/${player.name}](${baseTrackerLink}psn/${player.name})`;
                                            playerAccount.platformId = player.id.id;
                                            break;
                                        }
                                        case Platform_1.Platform.XBOX: {
                                            content = baseTrackerLink + "xbl/" + player.name;
                                            playerAccount.tracker = `[${baseTrackerLink}xbl/${player.name}](${baseTrackerLink}xbl/${player.name})`;
                                            playerAccount.platformId = player.name;
                                            break;
                                        }
                                        default: { //Should not happen
                                            await this.ls.warn(results, "Error reporting an account");
                                            await embedMessage.edit(embed.setDescription("I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"));
                                            return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                                        }
                                    }
                                    const trackerExists = await this.playerAccountService.getPlayerAccountByTrackerLink(content);
                                    if (trackerExists) {
                                        embed.fields = [];
                                        if (((_a = command.member) === null || _a === void 0 ? void 0 : _a.id) && (await this.playerAccountService.getPlayerAccountsByDiscordId((_b = command.member) === null || _b === void 0 ? void 0 : _b.id)).find(a => a.tracker.toLowerCase() === content.toLowerCase())) {
                                            await embedMessage.edit(embed.setDescription("You have already claimed this account!"));
                                        }
                                        else {
                                            await embedMessage.edit(embed.setDescription("That account has already been claimed!"));
                                        }
                                        return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                                    }
                                    resolve(playerAccount);
                                    return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS];
                                }
                            }
                            else {
                                return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT, "I'm sorry, I couldn't understand that, please try again."];
                            }
                        });
                        await embedMessage.edit(embed);
                        // Clear this 'finally'
                        collector.finally(async () => { });
                        // Go around again.
                        await collector.start();
                    }
                    else {
                        await this.ls.warn(results, "Error reporting an account");
                        await embedMessage.edit(embed.setDescription("I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"));
                        return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                    }
                }
                else {
                    await this.ls.warn("No uploaded result", "Error reporting an account");
                    await embedMessage.edit(embed.setDescription("I have encountered an error. Please try again, if this issue persists, please ping SovietShark or Riz"));
                    return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                }
            });
            await collector.start();
        });
    }
    async reportWithTracker(command, embed, embedMessage) {
        // eslint-disable-next-line no-async-promise-executor
        return new Promise(async (resolve) => {
            await embedMessage.edit(embed.setDescription("\"Please reply with the tracker url for your new account. (Times out in 1 minute)\""));
            const collector = new CollectorHelpers_1.MultiMessageCollectorHelper(command);
            collector.add(async (message) => {
                var _a, _b;
                const account = new PlayerAccount_inputs_1.PlayerAccountInput();
                let content;
                const INVALID_LINK_TUPLE = [CollectorHelpers_1.CollectorHelperExitStatus.FAIL];
                try {
                    const urlContent = new URL(message.content);
                    if (urlContent.hostname !== "rocketleague.tracker.network") {
                        return INVALID_LINK_TUPLE;
                    }
                    const pathContent = urlContent.pathname.split("/");
                    if (pathContent[0] !== "" || pathContent[1] !== "rocket-league" || pathContent[2] !== "profile"
                        || (pathContent.length === 6 && pathContent[5] !== "overview")
                        || pathContent.length > 6) {
                        return INVALID_LINK_TUPLE;
                    }
                    account.platformId = pathContent[4];
                    content = `https://rocketleague.tracker.network/rocket-league/profile/${pathContent[3]}/${pathContent[4]}`;
                }
                catch (e) {
                    await embedMessage.edit(embed.setDescription("That does not appear to be a valid rocket league tracker link, please try again"));
                    await message.delete();
                    return INVALID_LINK_TUPLE;
                }
                // Validate Link Uniqueness
                const trackerExists = await this.playerAccountService.getPlayerAccountByTrackerLink(content);
                if (trackerExists) {
                    if (((_a = command.member) === null || _a === void 0 ? void 0 : _a.id) && (await this.playerAccountService.getPlayerAccountsByDiscordId((_b = command.member) === null || _b === void 0 ? void 0 : _b.id)).find(a => a.tracker.toLowerCase() === content.toLowerCase())) {
                        await embedMessage.edit(embed.setDescription("You have already claimed this tracker link!"));
                        await message.delete();
                    }
                    else {
                        await embedMessage.edit(embed.setDescription("That tracker link has already been claimed!"));
                        await message.delete();
                    }
                    return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                }
                // Validate Link Validity
                // This is probably bad
                const response = await superagent.get(content).catch(() => {
                    return { notFound: true };
                });
                if (response.notFound) {
                    await embedMessage.edit(embed.setDescription("That does not appear to be a valid rocket league tracker link, please try again"));
                    await message.delete();
                    return INVALID_LINK_TUPLE;
                }
                await message.delete();
                const player = await this.playerService.getPlayerByDiscordId(command.author.id);
                let platformID; //
                switch (content.split("/")[5]) {
                    case "steam":
                        account.platform = Platform_1.Platform.STEAM;
                        if (isNaN(parseInt(content.split("/")[6]))) {
                            await embedMessage.edit(embed.setDescription("You have submitted a tracker account without a steamID64 please use https://steamid.io/ to find your steamID64 and report that tracker instead"));
                            return [CollectorHelpers_1.CollectorHelperExitStatus.FAIL];
                        }
                        else {
                            platformID = content.split("/")[6];
                        }
                        break;
                    case "xbl":
                        account.platform = Platform_1.Platform.XBOX;
                        platformID = decodeURI(content.split("/")[6]);
                        break;
                    case "psn":
                        account.platform = Platform_1.Platform.PS4;
                        platformID = decodeURI(content.split("/")[6]);
                        break;
                    case "epic":
                        await embedMessage.edit(embed.setDescription("Epic accounts can not be reported via tracker please report via replay file instead"));
                        return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                    default:
                        await embedMessage.edit(embed.setDescription("Could not auto-detect platform, please try again, and message League Ops if this continues."));
                        return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                }
                account.player = player.id;
                account.tracker = content;
                account.platformId = platformID;
                resolve(account);
                return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS];
            }, {
                timeout: 60000
            });
            await collector.start();
        });
    }
    async getPlayerAccountHistory(command) {
        // if (!command.args["mleid"]) {
        //     await command.reply("MLEID is missing, please use format `!accounts [mleid]`");
        //     return;
        // }
        //
        // const mleid = command.args["mleid"];
        // try {
        //     let accounts: PlayerAccount[];
        //     let player: Player;
        //     if (mleid === "me") {
        //         accounts = await this.playerAccountService.getPlayerAccountsByDiscordId(command.author.id);
        //         player = await this.playerService.getPlayerByDiscordId(command.author.id);
        //     } else {
        //         accounts = await this.playerAccountService.getPlayerAccountsByMLEID(mleid);
        //         player = await this.playerService.getPlayerByMLEID(mleid, true);
        //     }
        //     await command.reply(`${player.name}'s accounts: \n${accounts.map(a => `${a.platform} | ${a.tracker.split(" ").join("%20")} | ${a.platformId}`).join("\n")}`);
        // } catch (_e) {
        //     const e: Error = _e;
        //     if (e instanceof NotFoundError) {
        //         await command.reply("Invalid MLEID given, did you type it correctly?");
        //         return;
        //     }
        //     throw e;
        // }
        try {
            const accounts = await this.playerAccountService.getPlayerAccountsByDiscordId(command.author.id);
            const player = await this.playerService.getPlayerByDiscordId(command.author.id);
            const response = await this.des.getEmbed({
                title: `${player.name}'s accounts`,
                league: player.league,
                includeThumbnail: false,
                includeLogo: false,
                fields: accounts.map(pa => {
                    var _a, _b;
                    return ({
                        name: pa.platform,
                        text: ((_b = (_a = pa.tracker) === null || _a === void 0 ? void 0 : _a.split(" ")) === null || _b === void 0 ? void 0 : _b.join("%20")) ||
                            (pa.platformId
                                ? `https://rocketleague.tracker.network/rocket-league/profile/${this.platformService.platformToRtn(pa.platform)}/${pa.platformId}`.split(" ").join("%20") + " (Auto Generated Link)"
                                : "No Tracker Available."),
                        inline: false
                    });
                })
            });
            await command.reply(response);
        }
        catch (e) {
            if (e instanceof core_1.NotFoundError) {
                await command.reply("You have not been located in our Player Database." +
                    " Verify that you have been a Free Agent at one point before trying this command again");
                return;
            }
            throw e;
        }
    }
    async addPlayerAccount(command) {
        const embed = new discord_js_1.MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(League_1.League.UNKNOWN))
            .setTitle("Account Reporting Utility")
            .setDescription("Are you reporting with a `tracker` or a `replay`? If you are submitting an epic account, you must submit a ranked replay that you played the full duration of.")
            .addField("Tracker", Unicode_1.Unicode.NUM_ONE, true)
            .addField("Replay", Unicode_1.Unicode.NUM_TWO, true);
        const embedMessage = await command.reply(embed);
        await embedMessage.react(Unicode_1.Unicode.NUM_ONE);
        await embedMessage.react(Unicode_1.Unicode.NUM_TWO);
        const collector = new CollectorHelpers_1.MultiMessageCollectorHelper(command);
        await collector.add(async (reaction) => {
            let account;
            switch (reaction.emoji.name) {
                case Unicode_1.Unicode.NUM_ONE: {
                    if (reaction.message.channel.type !== "dm") {
                        await embedMessage.reactions.removeAll();
                    }
                    await embedMessage.edit(embed.spliceFields(0, embed.fields.length));
                    account = await this.reportWithTracker(command, embed, embedMessage);
                    break;
                }
                case Unicode_1.Unicode.NUM_TWO: {
                    if (reaction.message.channel.type !== "dm") {
                        await embedMessage.reactions.removeAll();
                    }
                    await embedMessage.edit(embed.spliceFields(0, embed.fields.length));
                    account = await this.reportWithReplay(command, embed, embedMessage);
                    break;
                }
                default: {
                    return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT];
                }
            }
            await embedMessage.edit(embed.spliceFields(0, embed.fields.length));
            if (reaction.message.channel.type !== "dm") {
                await embedMessage.reactions.removeAll();
            }
            await embedMessage.edit(embed.setDescription(`Adding a new account is permanent, and it cannot be removed. 
Please be sure you are the sole owner of this account before adding it. If you are sure, react with ${Unicode_1.Unicode.CHECKMARK_GREEN}, if you want to cancel, react with ${Unicode_1.Unicode.REJECT}`)
                .addField("Tracker Link", account.tracker)
                .addField("I am sure", Unicode_1.Unicode.CHECKMARK_GREEN)
                .addField("I am not sure", Unicode_1.Unicode.REJECT));
            const reactionFilterFunction = (reaction, user) => user.id === command.author.id && (reaction.emoji.name === Unicode_1.Unicode.CHECKMARK_GREEN || reaction.emoji.name === Unicode_1.Unicode.REJECT);
            embedMessage.react(Unicode_1.Unicode.CHECKMARK_GREEN).then(() => { embedMessage.react(Unicode_1.Unicode.REJECT); });
            collector.add(async (reaction) => {
                if (reaction.message.channel.type !== "dm") {
                    await embedMessage.reactions.removeAll();
                }
                await embedMessage.edit(embed.spliceFields(0, embed.fields.length));
                if (reaction.emoji.name === Unicode_1.Unicode.CHECKMARK_GREEN) {
                    if (reaction.message.channel.type !== "dm") {
                        await embedMessage.reactions.removeAll();
                    }
                    await embedMessage.edit(embed.spliceFields(0, embed.fields.length));
                    try {
                        await this.playerAccountService.createPlayerAccount(account);
                        await embedMessage.edit(embed.setDescription(`Thank you!\nAccount added! You can run ${BotPrefixes_1.BotPrefixes.EMILIO}accounts to confirm.`).spliceFields(0, embed.fields.length));
                        return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS];
                    }
                    catch (e) {
                        if (!(e instanceof Error))
                            throw e;
                        await this.ls.reportException(e, "Error while adding account");
                        embed.setDescription("I'm sorry, that account appears to be registered to another player.")
                            .spliceFields(0, embed.fields.length);
                        await embedMessage.edit(embed);
                        return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                    }
                }
                else {
                    await embedMessage.edit(embed.setDescription("Cancelled"));
                    return [CollectorHelpers_1.CollectorHelperExitStatus.DIE];
                }
            }, {
                filter: reactionFilterFunction,
                timeout: 60000,
                collectorTarget: embedMessage,
                collectorType: CollectorHelpers_1.CollectorType.REACTION
            });
            return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS];
        }, {
            collectorType: CollectorHelpers_1.CollectorType.REACTION,
            collectorTarget: embedMessage,
            filter: (arg0, user) => user.id === command.author.id
        })
            .start();
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BallchasingService),
    __metadata("design:type", Object)
], PlayerAccountsCommand.prototype, "ballchasingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], PlayerAccountsCommand.prototype, "brandingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerAccountService),
    __metadata("design:type", Object)
], PlayerAccountsCommand.prototype, "playerAccountService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], PlayerAccountsCommand.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ReplayFileService),
    __metadata("design:type", Object)
], PlayerAccountsCommand.prototype, "replayFileService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlatformService),
    __metadata("design:type", Object)
], PlayerAccountsCommand.prototype, "platformService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], PlayerAccountsCommand.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], PlayerAccountsCommand.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PsyonixService),
    __metadata("design:type", Object)
], PlayerAccountsCommand.prototype, "psyonixService", void 0);
__decorate([
    (0, discord_1.Command)("accounts"),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.PLAYER,
        description: "Get all the accounts you have reported for yourself",
        documentation: {
            verboseDescription: `Get all the accounts (trackers links, https://rocketleague.tracker.network) you have reported for yourself. To report a new account, use ${BotPrefixes_1.BotPrefixes.EMILIO}addAccount`,
        }
    }),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.PLAYER), (0, RateLimitGuard_1.RateLimitGuard)("accountLookup", 10)),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], PlayerAccountsCommand.prototype, "getPlayerAccountHistory", null);
__decorate([
    (0, discord_1.Command)("addAccount"),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.PLAYER,
        description: "Report a new account to League Operations",
        documentation: {
            verboseDescription: "Report a Steam/Xbox/PSN/Epic account to League Operations, using either a tracker link or replay file."
        }
    }),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.PLAYER), (0, RateLimitGuard_1.RateLimitGuard)("addAccount", 30)),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], PlayerAccountsCommand.prototype, "addPlayerAccount", null);
exports.PlayerAccountsCommand = PlayerAccountsCommand;
