import { Client } from "@typeit/discord";
import { inject, injectable } from "inversify";
import { Mode, modeToInt, modeToString } from "../../models/db/Enums/Mode";
import { ScrimType } from "../../models/db/Enums/ScrimType";
import { IPlayerService } from "../Player/PlayerService";
import { TYPES } from "../types";
import { IScrimManagerService } from "./ScrimManagerService";
import { IScrimInternalService } from "./ScrimInternalService";
import { League } from "../../models/db/Enums/League";
import { ScrimInternal } from "../../models/internal/Scrim/Scrim";
import { Player } from "../../models/db/Player/Player.type";
import { IReplayFileService, ReplayFileUploadDatas } from "../ReplayFile/ReplayFileService";
import { Unicode } from "../../models/db/Enums/Unicode";
import { ILogService } from "../Log/LogService";
import { IDiscordEmbedService } from "../DiscordEmbedService/DiscordEmbedService";
import { IScrimEmbedService } from "./ScrimEmbedService";
import { IDiscordHelperService, SafeDmResponse } from "../DiscordHelper/DiscordHelperService";
import { IScrimChannelService } from "./ScrimChannelService";
import { IPlayerAccountService } from "../Player/PlayerAccountService";
import { IScrimStateService } from "./ScrimStateService";
import { Message } from "discord.js";
import { ScrimState } from "../../models/internal/Scrim/ScrimState";
import { Platform } from "../../models/db/Enums/Platform";
import { BotPrefixes } from "../../models/db/Enums/BotPrefixes";

export interface IScrimCollectorService {
    /**
     * Apply collections in the context of settings collection.
     */
    applyCollectSettings(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Apply collections in the context of collecting players.
     */
    applyCollectPlayer(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Apply collections in the context of collecting pings.
     */
    applyCollectPings(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Apply collections in the context of pinged players.
     */
    applyConfirmPings(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Apply collections in the context of replay collection.
     */
    applyCollectReplays(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Apply collections in the context of replay confirmation.
     */
    applyConfirmReplays(scrim: ScrimInternal): Promise<boolean>;
}

@injectable()
export class ScrimCollectorService implements IScrimCollectorService {
    @inject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @inject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @inject(TYPES.ScrimStateService) sss: IScrimStateService;
    @inject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @inject(TYPES.ReplayFileService) replayFileService: IReplayFileService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.PlayerAccountService)
    playerAccountService: IPlayerAccountService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @inject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @inject(TYPES.ScrimChannelService) scs: IScrimChannelService;

    applyCollectSettings = async (scrim: ScrimInternal): Promise<boolean> => {
        const collected = (await this.sis.getCollected(scrim))[0];
        if (!collected.emoji || !collected.user) {
            return await this.sis.clearCollected(scrim);
        }

        // TODO: This can probably be a map or something
        // It's currently bad but it works so I haven't fixed it yet.
        switch (collected.emoji.name) {
            case `${Unicode.CHECKMARK_GREEN}`:
                await this.sis.setCollectConfirmationFrom(scrim, [
                    await this.playerService.getPlayerByDiscordId(scrim.hostDiscordId),
                ]);
                break;

            case `${Unicode.CANCEL}`:
                await this.sis.setCancelReason(scrim, "You have cancelled initialization.");
                break;

            case `${Unicode.CHECKMARK_BLUE}`:
                if (scrim.collectConfirmationFrom.length) {
                    await this.sis.collectConfirmation(
                        scrim,
                        await this.playerService.getPlayerByDiscordId(collected.user.id)
                    );
                }
                break;

            case `${Unicode.HANDS_HANDSHAKE}`:
                await this.sis.setIsCasualIfLegal(scrim, true);
                break;

            case `${Unicode.HANDS_MUSCLE}`:
                await this.sis.setIsCasualIfLegal(scrim, false);
                break;

            case `${Unicode.PERSON_ONE}`:
                await this.sis.setModeAndNumGamesIfLegal(scrim, Mode.SOLO);
                break;

            case `${Unicode.PERSON_TWO}`:
                await this.sis.setModeAndNumGamesIfLegal(scrim, Mode.DOUBLES);
                break;

            case `${Unicode.PERSON_THREE}`:
                await this.sis.setModeAndNumGamesIfLegal(scrim, Mode.STANDARD);
                break;

            case `${Unicode.NUM_ONE}`:
                await this.sis.setNumGamesIfLegal(scrim, 1);
                break;

            case `${Unicode.NUM_THREE}`:
                await this.sis.setNumGamesIfLegal(scrim, 3);
                break;

            case `${Unicode.NUM_FIVE}`:
                await this.sis.setNumGamesIfLegal(scrim, 5);
                break;

            case `${Unicode.NUM_SEVEN}`:
                await this.sis.setNumGamesIfLegal(scrim, 7);
                break;

            case `${Unicode.NUM_NINE}`:
                await this.sis.setNumGamesIfLegal(scrim, 9);
                break;

            case `${Unicode.LETTER_ABCD}`:
                await this.sis.setTypeAndNumGamesIfLegal(scrim, ScrimType.ROUND_ROBIN);
                break;

            case `${Unicode.ELEVATOR}`:
                await this.sis.setTypeAndNumGamesIfLegal(scrim, ScrimType.BEST_OF);
                break;

            case `${Unicode.PERSON_SILHOUETTE}`:
                await this.sis.setIsHostedIfLegal(scrim, !scrim.isHostedByAuthor);
                break;

            case `${Unicode.LETTER_F}`:
                await this.sis.setLeagueIfLegal(scrim, League.FOUNDATION);
                break;

            case `${Unicode.LETTER_A}`:
                await this.sis.setLeagueIfLegal(scrim, League.ACADEMY);
                break;

            case `${Unicode.LETTER_C}`:
                await this.sis.setLeagueIfLegal(scrim, League.CHAMPION);
                break;

            case `${Unicode.LETTER_M}`:
                await this.sis.setLeagueIfLegal(scrim, League.MASTER);
                break;

            case `${Unicode.LETTER_P}`:
                await this.sis.setLeagueIfLegal(scrim, League.PREMIER);
                break;

            // ez replay testing
            case `${Unicode.ROBOT}`: {
                const developers = ["112140878637707264", "190866782926536704", "353194025995730945"];
                if (developers.includes(scrim.authorDiscordId)) {
                    await this.sis.setDevMode(scrim);
                }
                break;
            }
        }

        return await this.sis.clearCollected(scrim);
    };

    applyCollectPlayer = async (scrim: ScrimInternal): Promise<boolean> => {
        const collected = (await this.sis.getCollected(scrim))[0];
        if (!collected.emoji || !collected.user) {
            return await this.sis.clearCollected(scrim);
        }

        let player: Player;
        // We try -> catch this because getPlayerByDiscordId throws an error if it fails.
        // We don't want to kill the scrim process if that fails, we just want to go back to collecting reactions.
        try {
            player = await this.playerService.getPlayerByDiscordId(collected.user.id, ["accounts"]);
        } catch (e) {
            const safeDm = await this.dhs.safeDm(
                collected.user,
                await this.des.getGenericEmbed("You must be a Free Agent to join scrims."),
                {
                    channel: await this.scs.getScrimChannel(scrim.league),
                    message: {
                        content: `${collected.user}`,
                        embed: await this.des.getEmbed(await this.ses.getOptsFailedToDm()),
                    },
                }
            );
            if (!safeDm.success && safeDm.message?.deletable) {
                safeDm.message.delete({ timeout: 30000 });
            }
            return await this.sis.clearCollected(scrim);
        }

        switch (collected.emoji.name) {
            // Solo-queue
            case `${Unicode.CHECKMARK_GREEN}`: {
                if (scrim.isHostedByAuthor && scrim.hostDiscordId === player.discordId) {
                    await this.sis.setCollectPingsFrom(scrim, player, false);
                    break;
                }

                const checks = await Promise.all([
                    this.verifications.isQueued(player),
                    this.verifications.hasAccounts(player),
                    this.verifications.isQueueBanned(player),
                    this.verifications.isLeagueLocked(scrim, player),
                    this.verifications.requiresPcPlayer(scrim, player),
                ]);
                const errors = checks.filter(e => e);
                if (errors.length) {
                    const safeDm = await this.dhs.safeDm(
                        collected.user,
                        await this.des.getGenericEmbed(
                            "You are unable to join this scrim.",
                            errors.join("\n"),
                            scrim.league
                        ),
                        {
                            channel: await this.scs.getScrimChannel(scrim.league),
                            message: {
                                content: `${collected.user}`,
                                embed: await this.des.getEmbed(await this.ses.getOptsFailedToDm()),
                            },
                        }
                    );
                    if (!safeDm.success && safeDm.message?.deletable) {
                        safeDm.message.delete({ timeout: 30000 });
                    }
                    return await this.sis.clearCollected(scrim);
                }

                const msgUrl = await this.sis.getQueueMessage(scrim);
                const safeDm = await this.dhs.safeDm(
                    collected.user,
                    await this.des.getEmbed(
                        await this.ses.getOptsQueuingWithTitle(
                            scrim,
                            "You have joined this scrim.",
                            `Once enough players have also joined this scrim, I will DM you with lobby information and teams.\n**The only way to leave this queue is to press ${
                                Unicode.CANCEL
                            } on the message with which you joined.** There is no way to leave your queue via command.${
                                msgUrl
                                    ? `\n\n[Your Scrim Message](${msgUrl?.url})\n\n**Ensure that the account you are playing on has been reported, replays will not be accepted if you do not. (You can use \`${BotPrefixes.EMILIO}addAccount\` to report a new one)**`
                                    : ""
                            }`
                        )
                    ),
                    {
                        channel: await this.scs.getScrimChannel(scrim.league),
                        message: {
                            content: `${collected.user}`,
                            embed: await this.des.getEmbed(await this.ses.getOptsFailedToDm()),
                        },
                    }
                );
                if (!safeDm.success) {
                    if (safeDm.message?.deletable) {
                        safeDm.message.delete({ timeout: 30000 });
                    }
                } else {
                    await this.sis.addPlayer(scrim, player);
                }
                break;
            }

            // Team-queue
            case `${Unicode.CHECKMARK_BLUE}`: {
                if (scrim.isHostedByAuthor && scrim.hostDiscordId === player.discordId) {
                    await this.sis.setCollectPingsFrom(scrim, player);
                    break;
                }

                if (scrim.scrimType === ScrimType.BEST_OF) {
                    const checks = await Promise.all([
                        this.verifications.isQueueBanned(player),
                        this.verifications.isQueuedInScrim(scrim, player),
                        this.verifications.isAlreadyTeamed(scrim, player),
                        this.verifications.isLeagueLocked(scrim, player),
                    ]);
                    const errors = checks.filter(e => e);
                    if (errors.length) {
                        const safeDm = await this.dhs.safeDm(
                            collected.user,
                            await this.des.getGenericEmbed(
                                "You are unable to join this scrim.",
                                errors.join("\n"),
                                scrim.league
                            ),
                            {
                                channel: await this.scs.getScrimChannel(scrim.league),
                                message: {
                                    content: `${collected.user}`,
                                    embed: await this.des.getEmbed(await this.ses.getOptsFailedToDm()),
                                },
                            }
                        );
                        if (!safeDm.success && safeDm.message?.deletable) {
                            safeDm.message.delete({ timeout: 30000 });
                        }
                        return await this.sis.clearCollected(scrim);
                    }

                    await this.sis.setCollectPingsFrom(scrim, player);
                }
                break;
            }

            // Leave queue
            case `${Unicode.CANCEL}`: {
                if (scrim.isHostedByAuthor && scrim.hostDiscordId === player.discordId) {
                    await collected.user.send(
                        await this.des.getEmbed(
                            await this.ses.getOptsQueuingWithTitle(scrim, "You have closed this scrim.")
                        )
                    );
                    await this.sis.setCancelReason(scrim, "This scrim has been closed by the host.");
                    break;
                }

                if (await this.sis.isQueued(scrim, player)) {
                    const team = await this.sis.getTeamByPlayer(scrim, player);
                    if (team) {
                        for (const teammate of team) {
                            this.discordClient.users.cache
                                .get(teammate.discordId)
                                ?.send(
                                    await this.des.getEmbed(
                                        await this.ses.getOptsQueuingWithTitle(
                                            scrim,
                                            "Your team has been removed from your scrim because one of your teammates left."
                                        )
                                    )
                                );
                        }
                    }
                    await this.sis.removeTeamAndPlayersByPlayer(scrim, player);
                    await collected.user.send(
                        await this.des.getEmbed(
                            await this.ses.getOptsQueuingWithTitle(scrim, "You have left this scrim.")
                        )
                    );
                }
                break;
            }
        }

        return await this.sis.clearCollected(scrim);
    };

    applyCollectPings = async (scrim: ScrimInternal): Promise<boolean> => {
        const collected = (await this.sis.getCollected(scrim))[0];
        if (!collected || !collected.message) {
            return await this.cleanCollectPings(scrim, collected?.message);
        }

        // If we fail to understand any of the mentions, don't accept anyone.
        // Filter out the pinger because we don't need them we're better than that.
        const playerDiscordIds = collected.message.mentions.members
            ?.map(e => e.id)
            .filter(e => e !== scrim.collectPingsFrom);
        if (!playerDiscordIds || !playerDiscordIds.length) {
            collected.message.reply("I couldn't figure out who you pinged.").then(m => {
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
            players = await Promise.all(playerDiscordIds.map(id => this.playerService.getPlayerByDiscordId(id)));
        } catch (e) {
            collected.message.reply("You pinged somebody who is not a player or Free Agent.").then(m => {
                if (m.deletable) {
                    m.delete({ timeout: 5000 });
                }
            });
            return await this.cleanCollectPings(scrim, collected.message, pingerPlayer, pingerIsQueued);
        }

        const checks = await Promise.all([
            this.verifications.isTeamTooBig(scrim, players, pingerWillPlay),
            this.verifications.isScrimTooFull(scrim, players),
            this.verifications.isTeamTooConsole(scrim, players),
            ...players.map(p => this.verifications.isQueued(p)),
            ...players.map(p => this.verifications.hasAccounts(p)),
            ...players.map(p => this.verifications.isQueueBanned(p)),
            ...players.map(p => this.verifications.isLeagueLocked(scrim, p)),
        ]);
        const errors = checks.filter(e => e);
        if (errors.length) {
            collected.message
                .reply(
                    await this.des.getGenericEmbed(
                        "You are unable to join this scrim with the pinged players for the following reasons.",
                        errors.join("\n"),
                        scrim.league
                    )
                )
                .then(m => {
                    if (m.deletable) {
                        m.delete({ timeout: 7500 });
                    }
                });
            return await this.cleanCollectPings(scrim, collected.message, pingerPlayer, pingerIsQueued);
        }

        // If something weird happens, tell the pinger
        // this shouldn't be an issue but hey who knows
        if (!(await this.sis.setCollectConfirmationFrom(scrim, players))) {
            collected.message.reply("There was an unknown error adding your team to this scrim.").then(m => {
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

    applyConfirmPings = async (scrim: ScrimInternal): Promise<boolean> => {
        const collected = await this.sis.getCollected(scrim);
        if (!collected.length) {
            return false;
        }

        // For each reaction collection, confirm it in the scrim
        for (const col of collected) {
            if (!col.emoji || !col.user) {
                continue;
            }
            if (col.emoji.name === `${Unicode.CHECKMARK_GREEN}`) {
                await this.sis.collectConfirmation(scrim, await this.playerService.getPlayerByDiscordId(col.user.id));
            }
        }

        // If everyone confirmed, send a DM to everyone and add them to the queue.
        // If any DMs fail, don't actually add players to the queue.
        if (!scrim.collectConfirmationFrom.length) {
            const players = await Promise.all(scrim.hasConfirmed.map(e => this.playerService.getPlayerByDiscordId(e)));

            const safeDmPromises: Array<Promise<SafeDmResponse>> = [];

            const msgUrl = await this.sis.getQueueMessage(scrim);
            for (const col of collected) {
                if (!col.emoji || !col.user) {
                    continue;
                }

                safeDmPromises.push(
                    this.dhs.safeDm(
                        col.user,
                        await this.des.getEmbed(
                            await this.ses.getOptsQueuingWithTitle(
                                scrim,
                                "You have joined this scrim.",
                                `Once enough players have also joined this scrim, I will DM you with lobby information and teams.\nYou can leave this scrim by reacting with ${
                                    Unicode.CANCEL
                                } to the same message you joined with.${
                                    msgUrl ? `\n\n[Your Scrim Message](${msgUrl?.url})` : ""
                                }`
                            )
                        ),
                        {
                            channel: await this.scs.getScrimChannel(scrim.league),
                            message: {
                                content: `${col.user}`,
                                embed: await this.des.getEmbed(await this.ses.getOptsFailedToDm()),
                            },
                        }
                    )
                );
            }

            const safeDmResponses = await Promise.all(safeDmPromises);

            if (safeDmResponses.every(e => e.success)) {
                scrim.collectPingsAsTeam
                    ? await this.sis.addPlayersAsTeamIfLegal(scrim, players)
                    : await this.sis.addPlayers(scrim, players);
            } else {
                safeDmResponses.map(async e => {
                    if (e.success) {
                        await this.dhs.safeDm(
                            e.user,
                            await this.des.getEmbed(
                                await this.ses.getOptsQueuingWithTitle(
                                    scrim,
                                    "Actually just kidding, I wasn't able to DM somebody in this group of players, so the entire batch has failed."
                                )
                            )
                        );
                    } else {
                        if (e.message?.deletable) {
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

    applyConfirmReplays = async (scrim: ScrimInternal): Promise<boolean> => {
        const collected = (await this.sis.getCollected(scrim))[0];
        if (!collected || !collected.emoji || !collected.user) {
            return false;
        }
        if (collected.emoji.name === `${Unicode.CHECKMARK_GREEN}`) {
            await this.sis.collectConfirmation(scrim, await this.playerService.getPlayerByDiscordId(collected.user.id));
        }

        return await this.sis.clearCollected(scrim);
    };

    applyCollectReplays = async (scrim: ScrimInternal): Promise<boolean> => {
        const collected = await this.sis.getCollected(scrim);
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
            if ((await this.sis.getNumReplays(scrim)) - scrim.replayFilesCollected < col.message.attachments.size) {
                col.message
                    .reply(
                        await this.des.getGenericEmbed(
                            "You uploaded more files than this scrim needs.",
                            undefined,
                            scrim.league
                        )
                    )
                    .then(m => {
                        if (m.deletable) {
                            m.delete({ timeout: 5000 });
                        }
                    });
                continue;
            }

            const uploadDataPromises: Promise<ReplayFileUploadDatas>[] = [];
            const directory = process.env.NODE_ENV === "production" ? "prod" : "dev";
            for (const attachment of col.message.attachments.values()) {
                if (!attachment?.name?.endsWith(".replay")) {
                    continue;
                }
                uploadDataPromises.push(
                    this.replayFileService.uploadReplayFile(attachment.url, directory, attachment.name, attachment.size)
                );
            }

            await this.sis.addReplaysCollected(scrim, uploadDataPromises.length);
            let reply: Promise<Message> | undefined = undefined;

            // If there's only 1 attachment, then we may have just been spammed messages, react instead of pinging.
            // Otherwise, tell them how many replays we got.
            if (col.message.attachments.size === 1) {
                col.message.react(`${Unicode.CHECKMARK_GREEN}`);
            } else {
                reply = col.message.reply(
                    await this.des.getGenericEmbed(
                        undefined,
                        `${uploadDataPromises.length} files are being uploaded and processed.\nThis message will be deleted after they are done.`,
                        scrim.league
                    )
                );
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

                await this.sis.pushReplayUploadResponses(
                    scrim,
                    uploadData.map(e => e.ballchasing)
                );
            } catch (e) {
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
    private cleanCollectPings = async (
        scrim: ScrimInternal,
        message?: Message,
        pingerPlayer?: Player,
        pingerIsQueued?: boolean
    ): Promise<boolean> => {
        if ((await this.sis.getCollectConfirmationFrom(scrim)) && message) {
            await this.sis.setPingsMessage(scrim, message);
        } else {
            if (message?.deletable) {
                message.delete();
            }
            if (pingerPlayer && pingerIsQueued) {
                await this.sis.addPlayer(scrim, pingerPlayer);
            }
            await this.sis.clearCollectPingsFrom(scrim);
        }

        return await this.sis.clearCollected(scrim);
    };

    private verifications = {
        isQueued: async (player: Player): Promise<string | undefined> => {
            const pScrim = await this.sms.getScrimBySnowflake(player.discordId);
            if (pScrim) {
                if (await this.sis.hasTimedOut(pScrim)) {
                    await this.sis.setCancelReason(pScrim, "Your scrim has timed out while waiting for replays.");
                    await this.sss.queueJob(pScrim, ScrimState.CANCEL);
                    return `${player.name}'s previous scrim has timed out. Please wait for their Scrim Cancelled DM before attempting to requeue.`;
                } else {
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
        isQueuedInScrim: async (scrim: ScrimInternal, player: Player): Promise<string | undefined> => {
            if ((await this.sms.getScrimBySnowflake(player.discordId)) && !(await this.sis.isQueued(scrim, player))) {
                return "You may only join one scrim at a time.";
            }
        },

        isAlreadyTeamed: async (scrim: ScrimInternal, player: Player): Promise<string | undefined> => {
            if (await this.sis.getTeamByPlayer(scrim, player)) {
                return "You already have a team in this scrim. Please leave the queue before joining with a new team.";
            }
        },

        isLeagueLocked: async (scrim: ScrimInternal, player: Player): Promise<string | undefined> => {
            if (!(await this.sis.isLeagueAllowedToJoin(scrim, player))) {
                return `${player.name} may only join scrims of their own league.`;
            }
        },

        hasAccounts: async (player: Player): Promise<string | undefined> => {
            const accounts = await this.playerAccountService.getPlayerAccountsByMLEID(player.mleid);
            if (!accounts.length) {
                return `${player.name} has no reported accounts.`;
            }
        },

        requiresPcPlayer: async (scrim: ScrimInternal, player: Player): Promise<string | undefined> => {
            if (
                !scrim.isCasual &&
                !(await this.sis.hasPcPlayer(scrim)) &&
                (await this.sis.getSpotsRemaining(scrim)) <= 1
            ) {
                let isPcPlayer = false;
                for (const account of player.accounts.getItems()) {
                    if (account.platform === Platform.STEAM || account.platform === Platform.EPIC) {
                        isPcPlayer = true;
                        break;
                    }
                }
                if (!isPcPlayer) {
                    return `${player.name} does not have any reported PC accounts and this scrim requires a PC player.`;
                }
            }
        },

        isTeamTooBig: async (
            scrim: ScrimInternal,
            players: Array<Player>,
            pingerWillPlay: boolean
        ): Promise<string | undefined> => {
            if (
                scrim.collectPingsAsTeam &&
                (pingerWillPlay ? players.length + 1 : players.length) > modeToInt(scrim.mode)
            ) {
                return `You pinged too many teammates for ${modeToString(scrim.mode)}.`;
            }
        },

        isTeamTooConsole: async (scrim: ScrimInternal, players: Array<Player>): Promise<string | undefined> => {
            if (!scrim.isCasual && !(await this.sis.hasPcPlayer(scrim))) {
                const isPcPlayer = await Promise.all(players.map(this.playerService.isPcPlayer));
                if (isPcPlayer.every(e => !e)) {
                    return "You pinged exclusively console players and this scrim needs a PC player for replays.";
                }
            }
        },

        isScrimTooFull: async (scrim: ScrimInternal, players: Array<Player>): Promise<string | undefined> => {
            if (players.length > (await this.sis.getSpotsRemaining(scrim))) {
                return "There aren't enough spots left for this team.";
            }
        },

        isQueueBanned: async (player: Player): Promise<string | undefined> => {
            if (await this.sms.isQueueBanned(player.discordId)) {
                return `${player.name} is currently banned from joining queues.`;
            }
        },
    };
}
