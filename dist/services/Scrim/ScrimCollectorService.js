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
exports.ScrimCollectorService = void 0;
const discord_1 = require("@typeit/discord");
const inversify_1 = require("inversify");
const Mode_1 = require("../../models/db/Enums/Mode");
const ScrimType_1 = require("../../models/db/Enums/ScrimType");
const types_1 = require("../types");
const League_1 = require("../../models/db/Enums/League");
const Unicode_1 = require("../../models/db/Enums/Unicode");
const ScrimState_1 = require("../../models/internal/Scrim/ScrimState");
const Platform_1 = require("../../models/db/Enums/Platform");
const BotPrefixes_1 = require("../../models/db/Enums/BotPrefixes");
let ScrimCollectorService = class ScrimCollectorService {
    constructor() {
        this.applyCollectSettings = async (scrim) => {
            const collected = (await this.sis.getCollected(scrim))[0];
            if (!collected.emoji || !collected.user) {
                return await this.sis.clearCollected(scrim);
            }
            // TODO: This can probably be a map or something
            // It's currently bad but it works so I haven't fixed it yet.
            switch (collected.emoji.name) {
                case `${Unicode_1.Unicode.CHECKMARK_GREEN}`:
                    await this.sis.setCollectConfirmationFrom(scrim, [await this.playerService.getPlayerByDiscordId(scrim.hostDiscordId)]);
                    break;
                case `${Unicode_1.Unicode.CANCEL}`:
                    await this.sis.setCancelReason(scrim, "You have cancelled initialization.");
                    break;
                case `${Unicode_1.Unicode.CHECKMARK_BLUE}`:
                    if (scrim.collectConfirmationFrom.length) {
                        await this.sis.collectConfirmation(scrim, await this.playerService.getPlayerByDiscordId(collected.user.id));
                    }
                    break;
                case `${Unicode_1.Unicode.HANDS_HANDSHAKE}`:
                    await this.sis.setIsCasualIfLegal(scrim, true);
                    break;
                case `${Unicode_1.Unicode.HANDS_MUSCLE}`:
                    await this.sis.setIsCasualIfLegal(scrim, false);
                    break;
                case `${Unicode_1.Unicode.PERSON_ONE}`:
                    await this.sis.setModeAndNumGamesIfLegal(scrim, Mode_1.Mode.SOLO);
                    break;
                case `${Unicode_1.Unicode.PERSON_TWO}`:
                    await this.sis.setModeAndNumGamesIfLegal(scrim, Mode_1.Mode.DOUBLES);
                    break;
                case `${Unicode_1.Unicode.PERSON_THREE}`:
                    await this.sis.setModeAndNumGamesIfLegal(scrim, Mode_1.Mode.STANDARD);
                    break;
                case `${Unicode_1.Unicode.NUM_ONE}`:
                    await this.sis.setNumGamesIfLegal(scrim, 1);
                    break;
                case `${Unicode_1.Unicode.NUM_THREE}`:
                    await this.sis.setNumGamesIfLegal(scrim, 3);
                    break;
                case `${Unicode_1.Unicode.NUM_FIVE}`:
                    await this.sis.setNumGamesIfLegal(scrim, 5);
                    break;
                case `${Unicode_1.Unicode.NUM_SEVEN}`:
                    await this.sis.setNumGamesIfLegal(scrim, 7);
                    break;
                case `${Unicode_1.Unicode.NUM_NINE}`:
                    await this.sis.setNumGamesIfLegal(scrim, 9);
                    break;
                case `${Unicode_1.Unicode.LETTER_ABCD}`:
                    await this.sis.setTypeAndNumGamesIfLegal(scrim, ScrimType_1.ScrimType.ROUND_ROBIN);
                    break;
                case `${Unicode_1.Unicode.ELEVATOR}`:
                    await this.sis.setTypeAndNumGamesIfLegal(scrim, ScrimType_1.ScrimType.BEST_OF);
                    break;
                case `${Unicode_1.Unicode.PERSON_SILHOUETTE}`:
                    await this.sis.setIsHostedIfLegal(scrim, !scrim.isHostedByAuthor);
                    break;
                case `${Unicode_1.Unicode.LETTER_F}`:
                    await this.sis.setLeagueIfLegal(scrim, League_1.League.FOUNDATION);
                    break;
                case `${Unicode_1.Unicode.LETTER_A}`:
                    await this.sis.setLeagueIfLegal(scrim, League_1.League.ACADEMY);
                    break;
                case `${Unicode_1.Unicode.LETTER_C}`:
                    await this.sis.setLeagueIfLegal(scrim, League_1.League.CHAMPION);
                    break;
                case `${Unicode_1.Unicode.LETTER_M}`:
                    await this.sis.setLeagueIfLegal(scrim, League_1.League.MASTER);
                    break;
                case `${Unicode_1.Unicode.LETTER_P}`:
                    await this.sis.setLeagueIfLegal(scrim, League_1.League.PREMIER);
                    break;
                // ez replay testing
                case `${Unicode_1.Unicode.ROBOT}`: {
                    const developers = ["112140878637707264", "190866782926536704", "353194025995730945"];
                    if (developers.includes(scrim.authorDiscordId)) {
                        await this.sis.setDevMode(scrim);
                    }
                    break;
                }
            }
            return await this.sis.clearCollected(scrim);
        };
        this.applyCollectPlayer = async (scrim) => {
            var _a, _b, _c, _d, _e;
            const collected = (await this.sis.getCollected(scrim))[0];
            if (!collected.emoji || !collected.user) {
                return await this.sis.clearCollected(scrim);
            }
            let player;
            // We try -> catch this because getPlayerByDiscordId throws an error if it fails.
            // We don't want to kill the scrim process if that fails, we just want to go back to collecting reactions.
            try {
                player = await this.playerService.getPlayerByDiscordId(collected.user.id, ["accounts"]);
            }
            catch (e) {
                const safeDm = await this.dhs.safeDm(collected.user, await this.des.getGenericEmbed("You must be a Free Agent to join scrims."), {
                    channel: await this.scs.getScrimChannel(scrim.league),
                    message: {
                        content: `${collected.user}`,
                        embed: await this.des.getEmbed(await this.ses.getOptsFailedToDm())
                    }
                });
                if (!safeDm.success && ((_a = safeDm.message) === null || _a === void 0 ? void 0 : _a.deletable)) {
                    safeDm.message.delete({ timeout: 30000 });
                }
                return await this.sis.clearCollected(scrim);
            }
            switch (collected.emoji.name) {
                // Solo-queue
                case `${Unicode_1.Unicode.CHECKMARK_GREEN}`: {
                    if (scrim.isHostedByAuthor && scrim.hostDiscordId === player.discordId) {
                        await this.sis.setCollectPingsFrom(scrim, player, false);
                        break;
                    }
                    const checks = (await Promise.all([
                        this.verifications.isQueued(player),
                        this.verifications.hasAccounts(player),
                        this.verifications.isQueueBanned(player),
                        this.verifications.isLeagueLocked(scrim, player),
                        this.verifications.requiresPcPlayer(scrim, player)
                    ]));
                    const errors = checks.filter(e => e);
                    if (errors.length) {
                        const safeDm = await this.dhs.safeDm(collected.user, await this.des.getGenericEmbed("You are unable to join this scrim.", errors.join("\n"), scrim.league), {
                            channel: await this.scs.getScrimChannel(scrim.league),
                            message: {
                                content: `${collected.user}`,
                                embed: await this.des.getEmbed(await this.ses.getOptsFailedToDm())
                            }
                        });
                        if (!safeDm.success && ((_b = safeDm.message) === null || _b === void 0 ? void 0 : _b.deletable)) {
                            safeDm.message.delete({ timeout: 30000 });
                        }
                        return await this.sis.clearCollected(scrim);
                    }
                    const msgUrl = await this.sis.getQueueMessage(scrim);
                    const safeDm = await this.dhs.safeDm(collected.user, await this.des.getEmbed(await this.ses.getOptsQueuingWithTitle(scrim, "You have joined this scrim.", `Once enough players have also joined this scrim, I will DM you with lobby information and teams.\n**The only way to leave this queue is to press ${Unicode_1.Unicode.CANCEL} on the message with which you joined.** There is no way to leave your queue via command.${msgUrl ? `\n\n[Your Scrim Message](${msgUrl === null || msgUrl === void 0 ? void 0 : msgUrl.url})\n\n**Ensure that the account you are playing on has been reported, replays will not be accepted if you do not. (You can use \`${BotPrefixes_1.BotPrefixes.EMILIO}addAccount\` to report a new one)**` : ""}`)), {
                        channel: await this.scs.getScrimChannel(scrim.league),
                        message: {
                            content: `${collected.user}`,
                            embed: await this.des.getEmbed(await this.ses.getOptsFailedToDm())
                        }
                    });
                    if (!safeDm.success) {
                        if ((_c = safeDm.message) === null || _c === void 0 ? void 0 : _c.deletable) {
                            safeDm.message.delete({ timeout: 30000 });
                        }
                    }
                    else {
                        await this.sis.addPlayer(scrim, player);
                    }
                    break;
                }
                // Team-queue
                case `${Unicode_1.Unicode.CHECKMARK_BLUE}`: {
                    if (scrim.isHostedByAuthor && scrim.hostDiscordId === player.discordId) {
                        await this.sis.setCollectPingsFrom(scrim, player);
                        break;
                    }
                    if (scrim.scrimType === ScrimType_1.ScrimType.BEST_OF) {
                        const checks = (await Promise.all([
                            this.verifications.isQueueBanned(player),
                            this.verifications.isQueuedInScrim(scrim, player),
                            this.verifications.isAlreadyTeamed(scrim, player),
                            this.verifications.isLeagueLocked(scrim, player)
                        ]));
                        const errors = checks.filter(e => e);
                        if (errors.length) {
                            const safeDm = await this.dhs.safeDm(collected.user, await this.des.getGenericEmbed("You are unable to join this scrim.", errors.join("\n"), scrim.league), {
                                channel: await this.scs.getScrimChannel(scrim.league),
                                message: {
                                    content: `${collected.user}`,
                                    embed: await this.des.getEmbed(await this.ses.getOptsFailedToDm())
                                }
                            });
                            if (!safeDm.success && ((_d = safeDm.message) === null || _d === void 0 ? void 0 : _d.deletable)) {
                                safeDm.message.delete({ timeout: 30000 });
                            }
                            return await this.sis.clearCollected(scrim);
                        }
                        await this.sis.setCollectPingsFrom(scrim, player);
                    }
                    break;
                }
                // Leave queue
                case `${Unicode_1.Unicode.CANCEL}`: {
                    if (scrim.isHostedByAuthor && scrim.hostDiscordId === player.discordId) {
                        await collected.user.send(await this.des.getEmbed(await this.ses.getOptsQueuingWithTitle(scrim, "You have closed this scrim.")));
                        await this.sis.setCancelReason(scrim, "This scrim has been closed by the host.");
                        break;
                    }
                    if (await this.sis.isQueued(scrim, player)) {
                        const team = await this.sis.getTeamByPlayer(scrim, player);
                        if (team) {
                            for (const teammate of team) {
                                (_e = this.discordClient.users.cache.get(teammate.discordId)) === null || _e === void 0 ? void 0 : _e.send(await this.des.getEmbed(await this.ses.getOptsQueuingWithTitle(scrim, "Your team has been removed from your scrim because one of your teammates left.")));
                            }
                        }
                        await this.sis.removeTeamAndPlayersByPlayer(scrim, player);
                        await collected.user.send(await this.des.getEmbed(await this.ses.getOptsQueuingWithTitle(scrim, "You have left this scrim.")));
                    }
                    break;
                }
            }
            return await this.sis.clearCollected(scrim);
        };
        this.applyCollectPings = async (scrim) => {
            var _a;
            const collected = (await this.sis.getCollected(scrim))[0];
            if (!collected || !collected.message) {
                return await this.cleanCollectPings(scrim, collected === null || collected === void 0 ? void 0 : collected.message);
            }
            // If we fail to understand any of the mentions, don't accept anyone.
            // Filter out the pinger because we don't need them we're better than that.
            const playerDiscordIds = (_a = collected.message.mentions.members) === null || _a === void 0 ? void 0 : _a.map(e => e.id).filter(e => e !== scrim.collectPingsFrom);
            if (!playerDiscordIds || !playerDiscordIds.length) {
                collected.message.reply("I couldn't figure out who you pinged.")
                    .then(m => {
                    if (m.deletable) {
                        m.delete({ timeout: 5000 });
                    }
                });
                return await this.cleanCollectPings(scrim, collected.message);
            }
            // If the pinger is already queued, we want to remove them
            // so that all the following verifications count the potential new team properly.
            // We remember that they were queued and add them back if necessary after the confirmation collector.
            const pingerPlayer = await this.playerService.getPlayerByDiscordId(collected.message.author.id, ["accounts"]);
            const pingerIsQueued = await this.sis.isQueued(scrim, pingerPlayer);
            if (pingerIsQueued) {
                await this.sis.removePlayer(scrim, pingerPlayer);
            }
            const pingerWillPlay = !(scrim.isHostedByAuthor && pingerPlayer.discordId === scrim.hostDiscordId);
            // Stop if anyone is not a player.
            // We try -> catch this because getPlayerByDiscordId throws an error if it fails.
            // We don't want to kill the scrim process if that fails, we just want to go back to collecting reactions.
            let players;
            try {
                players = await Promise.all(playerDiscordIds.map((id) => this.playerService.getPlayerByDiscordId(id)));
            }
            catch (e) {
                collected.message.reply("You pinged somebody who is not a player or Free Agent.")
                    .then(m => {
                    if (m.deletable) {
                        m.delete({ timeout: 5000 });
                    }
                });
                return await this.cleanCollectPings(scrim, collected.message, pingerPlayer, pingerIsQueued);
            }
            const checks = (await Promise.all([
                this.verifications.isTeamTooBig(scrim, players, pingerWillPlay),
                this.verifications.isScrimTooFull(scrim, players),
                this.verifications.isTeamTooConsole(scrim, players),
                ...players.map(p => this.verifications.isQueued(p)),
                ...players.map(p => this.verifications.hasAccounts(p)),
                ...players.map(p => this.verifications.isQueueBanned(p)),
                ...players.map(p => this.verifications.isLeagueLocked(scrim, p)),
            ]));
            const errors = checks.filter(e => e);
            if (errors.length) {
                collected.message.reply(await this.des.getGenericEmbed("You are unable to join this scrim with the pinged players for the following reasons.", errors.join("\n"), scrim.league)).then(m => {
                    if (m.deletable) {
                        m.delete({ timeout: 7500 });
                    }
                });
                return await this.cleanCollectPings(scrim, collected.message, pingerPlayer, pingerIsQueued);
            }
            // If something weird happens, tell the pinger
            // this shouldn't be an issue but hey who knows
            if (!(await this.sis.setCollectConfirmationFrom(scrim, players))) {
                collected.message.reply("There was an unknown error adding your team to this scrim.")
                    .then(m => {
                    if (m.deletable) {
                        m.delete({ timeout: 5000 });
                    }
                });
                return await this.cleanCollectPings(scrim, collected.message, pingerPlayer, pingerIsQueued);
            }
            /*
                If the scrim is hosted, and the pinger is the author, they cannot play, so we do not add them anywhere
                Otherwise, the author should be included, but does not need confirmation, as they implicitly confirm
                by initiating this process.
            */
            if (pingerWillPlay) {
                scrim.hasConfirmed.push(pingerPlayer.discordId);
            }
            return await this.cleanCollectPings(scrim, collected.message, pingerPlayer, pingerIsQueued);
        };
        this.applyConfirmPings = async (scrim) => {
            const collected = (await this.sis.getCollected(scrim));
            if (!collected.length) {
                return false;
            }
            // For each reaction collection, confirm it in the scrim
            for (const col of collected) {
                if (!col.emoji || !col.user) {
                    continue;
                }
                if (col.emoji.name === `${Unicode_1.Unicode.CHECKMARK_GREEN}`) {
                    await this.sis.collectConfirmation(scrim, await this.playerService.getPlayerByDiscordId(col.user.id));
                }
            }
            // If everyone confirmed, send a DM to everyone and add them to the queue.
            // If any DMs fail, don't actually add players to the queue.
            if (!scrim.collectConfirmationFrom.length) {
                const players = await Promise.all(scrim.hasConfirmed.map(e => this.playerService.getPlayerByDiscordId(e)));
                const safeDmPromises = [];
                const msgUrl = await this.sis.getQueueMessage(scrim);
                for (const col of collected) {
                    if (!col.emoji || !col.user) {
                        continue;
                    }
                    safeDmPromises.push(this.dhs.safeDm(col.user, await this.des.getEmbed(await this.ses.getOptsQueuingWithTitle(scrim, "You have joined this scrim.", `Once enough players have also joined this scrim, I will DM you with lobby information and teams.\nYou can leave this scrim by reacting with ${Unicode_1.Unicode.CANCEL} to the same message you joined with.${msgUrl ? `\n\n[Your Scrim Message](${msgUrl === null || msgUrl === void 0 ? void 0 : msgUrl.url})` : ""}`)), {
                        channel: await this.scs.getScrimChannel(scrim.league),
                        message: {
                            content: `${col.user}`,
                            embed: await this.des.getEmbed(await this.ses.getOptsFailedToDm())
                        }
                    }));
                }
                const safeDmResponses = await Promise.all(safeDmPromises);
                if (safeDmResponses.every(e => e.success)) {
                    scrim.collectPingsAsTeam
                        ? await this.sis.addPlayersAsTeamIfLegal(scrim, players)
                        : await this.sis.addPlayers(scrim, players);
                }
                else {
                    safeDmResponses.map(async (e) => {
                        var _a;
                        if (e.success) {
                            await this.dhs.safeDm(e.user, await this.des.getEmbed(await this.ses.getOptsQueuingWithTitle(scrim, "Actually just kidding, I wasn't able to DM somebody in this group of players, so the entire batch has failed.")));
                        }
                        else {
                            if ((_a = e.message) === null || _a === void 0 ? void 0 : _a.deletable) {
                                e.message.delete({ timeout: 30000 });
                            }
                        }
                    });
                }
            }
            // Clear out all our settings before going back into the queue loop.
            await this.sis.clearPingsMessage(scrim);
            await this.sis.clearCollectPingsFrom(scrim);
            await this.sis.clearCollectConfirmationFrom(scrim);
            return await this.sis.clearCollected(scrim);
        };
        this.applyConfirmReplays = async (scrim) => {
            const collected = (await this.sis.getCollected(scrim))[0];
            if (!collected || !collected.emoji || !collected.user) {
                return false;
            }
            if (collected.emoji.name === `${Unicode_1.Unicode.CHECKMARK_GREEN}`) {
                await this.sis.collectConfirmation(scrim, await this.playerService.getPlayerByDiscordId(collected.user.id));
            }
            return await this.sis.clearCollected(scrim);
        };
        this.applyCollectReplays = async (scrim) => {
            var _a;
            const collected = (await this.sis.getCollected(scrim));
            if (!collected.length) {
                return false;
            }
            for (const col of collected) {
                if (!col.message) {
                    continue;
                }
                // Stop if there are too many files or no files.
                if (!col.message.attachments.size) {
                    continue;
                }
                if ((await this.sis.getNumReplays(scrim) - scrim.replayFilesCollected) < col.message.attachments.size) {
                    col.message.reply(await this.des.getGenericEmbed("You uploaded more files than this scrim needs.", undefined, scrim.league)).then(m => {
                        if (m.deletable) {
                            m.delete({ timeout: 5000 });
                        }
                    });
                    continue;
                }
                const uploadDataPromises = [];
                const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
                for (const attachment of col.message.attachments.values()) {
                    if (!((_a = attachment === null || attachment === void 0 ? void 0 : attachment.name) === null || _a === void 0 ? void 0 : _a.endsWith(".replay"))) {
                        continue;
                    }
                    uploadDataPromises.push(this.replayFileService.uploadReplayFile(attachment.url, directory, attachment.name, attachment.size));
                }
                await this.sis.addReplaysCollected(scrim, uploadDataPromises.length);
                let reply = undefined;
                // If there's only 1 attachment, then we may have just been spammed messages, react instead of pinging.
                // Otherwise, tell them how many replays we got.
                if (col.message.attachments.size === 1) {
                    col.message.react(`${Unicode_1.Unicode.CHECKMARK_GREEN}`);
                }
                else {
                    reply = col.message.reply(await this.des.getGenericEmbed(undefined, `${uploadDataPromises.length} files are being uploaded and processed.\nThis message will be deleted after they are done.`, scrim.league));
                }
                // After we get the replay data back, save it to the scrim.
                try {
                    const uploadData = await Promise.all(uploadDataPromises);
                    if (col.message.deletable) {
                        col.message.delete();
                    }
                    if (reply) {
                        reply.then(m => {
                            if (m.deletable) {
                                m.delete({ timeout: 1000 });
                            }
                        });
                    }
                    await this.sis.pushReplayUploadResponses(scrim, uploadData.map(e => e.ballchasing));
                }
                catch (e) {
                    if (!(e instanceof Error))
                        throw e;
                    await this.ls.reportException(e, `${scrim.state} Ballchasing API Error`);
                    throw e;
                }
            }
            return await this.sis.clearCollected(scrim);
        };
        /**
         * If we need to collect confirmation, set our pings message.
         * Otherwise, add the player back to the scrim if needed and clean up.
         */
        this.cleanCollectPings = async (scrim, message, pingerPlayer, pingerIsQueued) => {
            if (await this.sis.getCollectConfirmationFrom(scrim) && message) {
                await this.sis.setPingsMessage(scrim, message);
            }
            else {
                if (message === null || message === void 0 ? void 0 : message.deletable) {
                    message.delete();
                }
                if (pingerPlayer && pingerIsQueued) {
                    await this.sis.addPlayer(scrim, pingerPlayer);
                }
                await this.sis.clearCollectPingsFrom(scrim);
            }
            return await this.sis.clearCollected(scrim);
        };
        this.verifications = {
            isQueued: async (player) => {
                const pScrim = await this.sms.getScrimBySnowflake(player.discordId);
                if (pScrim) {
                    if (await this.sis.hasTimedOut(pScrim)) {
                        await this.sis.setCancelReason(pScrim, "Your scrim has timed out while waiting for replays.");
                        await this.sss.queueJob(pScrim, ScrimState_1.ScrimState.CANCEL);
                        return `${player.name}'s previous scrim has timed out. Please wait for their Scrim Cancelled DM before attempting to requeue.`;
                    }
                    else {
                        return `${player.name} may only join one scrim at a time.`;
                    }
                }
            },
            /**
             * Ensure that if the player is queued already, that it's in this scrim.
             * This way, players who join a scrim can add teammates after the fact.
             * If we didn't do this, we'd have to figure out how scrim creators could
             * generate their teams in DMs, which is certainly doable but would be more complicated
             * than just having them react to their scrim and ping their teammates.
             */
            isQueuedInScrim: async (scrim, player) => {
                if (await this.sms.getScrimBySnowflake(player.discordId) &&
                    !(await this.sis.isQueued(scrim, player))) {
                    return "You may only join one scrim at a time.";
                }
            },
            isAlreadyTeamed: async (scrim, player) => {
                if (await this.sis.getTeamByPlayer(scrim, player)) {
                    return "You already have a team in this scrim. Please leave the queue before joining with a new team.";
                }
            },
            isLeagueLocked: async (scrim, player) => {
                if (!(await this.sis.isLeagueAllowedToJoin(scrim, player))) {
                    return `${player.name} may only join scrims of their own league.`;
                }
            },
            hasAccounts: async (player) => {
                const accounts = await this.playerAccountService.getPlayerAccountsByMLEID(player.mleid);
                if (!accounts.length) {
                    return `${player.name} has no reported accounts.`;
                }
            },
            requiresPcPlayer: async (scrim, player) => {
                if (!scrim.isCasual && !(await this.sis.hasPcPlayer(scrim)) &&
                    await this.sis.getSpotsRemaining(scrim) <= 1) {
                    let isPcPlayer = false;
                    for (const account of player.accounts.getItems()) {
                        if (account.platform === Platform_1.Platform.STEAM || account.platform === Platform_1.Platform.EPIC) {
                            isPcPlayer = true;
                            break;
                        }
                    }
                    if (!isPcPlayer) {
                        return `${player.name} does not have any reported PC accounts and this scrim requires a PC player.`;
                    }
                }
            },
            isTeamTooBig: async (scrim, players, pingerWillPlay) => {
                if (scrim.collectPingsAsTeam && (pingerWillPlay ? players.length + 1 : players.length) > (0, Mode_1.modeToInt)(scrim.mode)) {
                    return `You pinged too many teammates for ${(0, Mode_1.modeToString)(scrim.mode)}.`;
                }
            },
            isTeamTooConsole: async (scrim, players) => {
                if (!scrim.isCasual && !(await this.sis.hasPcPlayer(scrim))) {
                    const isPcPlayer = await Promise.all(players.map(this.playerService.isPcPlayer));
                    if (isPcPlayer.every(e => !e)) {
                        return "You pinged exclusively console players and this scrim needs a PC player for replays.";
                    }
                }
            },
            isScrimTooFull: async (scrim, players) => {
                if (players.length > await this.sis.getSpotsRemaining(scrim)) {
                    return "There aren't enough spots left for this team.";
                }
            },
            isQueueBanned: async (player) => {
                if (await this.sms.isQueueBanned(player.discordId)) {
                    return `${player.name} is currently banned from joining queues.`;
                }
            }
        };
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimEmbedService),
    __metadata("design:type", Object)
], ScrimCollectorService.prototype, "ses", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], ScrimCollectorService.prototype, "sis", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], ScrimCollectorService.prototype, "sss", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimManagerService),
    __metadata("design:type", Object)
], ScrimCollectorService.prototype, "sms", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ReplayFileService),
    __metadata("design:type", Object)
], ScrimCollectorService.prototype, "replayFileService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], ScrimCollectorService.prototype, "playerService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerAccountService),
    __metadata("design:type", Object)
], ScrimCollectorService.prototype, "playerAccountService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], ScrimCollectorService.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ScrimCollectorService.prototype, "ls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], ScrimCollectorService.prototype, "des", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], ScrimCollectorService.prototype, "dhs", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimChannelService),
    __metadata("design:type", Object)
], ScrimCollectorService.prototype, "scs", void 0);
ScrimCollectorService = __decorate([
    (0, inversify_1.injectable)()
], ScrimCollectorService);
exports.ScrimCollectorService = ScrimCollectorService;
