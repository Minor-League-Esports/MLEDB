import {Client, Message, MessageReaction, User} from "discord.js";
import {inject, injectable} from "inversify";
import {CollectorHelperExitStatus, CollectorHelperFunctionOutput} from "../../bot/helpers/CollectorHelpers";
import {Mode, modeToInt, modeToString} from "../../models/db/Enums/Mode";
import {ScrimType} from "../../models/db/Enums/ScrimType";
import {IPlayerService} from "../Player/PlayerService";
import {TYPES} from "../types";
import {IScrimManagerService} from "./ScrimManagerService";
import {IScrimPendingService} from "./ScrimPendingService";
import {IScrimQueuingService} from "./ScrimQueuingService";
import {IScrimInternalService} from "./ScrimInternalService";
import {IScrimSetupService} from "./ScrimSetupService";
import {League} from "../../models/db/Enums/League";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {Player} from "../../models/db/Player/Player.type";
import {IReplayFileService, ReplayFileUploadDatas} from "../ReplayFile/ReplayFileService";
import {Unicode} from "../../models/db/Enums/Unicode";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";

export interface IScrimCollectorService {

    collectReaction(scrim: ScrimInternal, remove?: boolean): (reaction: MessageReaction, user: User) => Promise<CollectorHelperFunctionOutput>;

    collectMessage(scrim: ScrimInternal, remove?: boolean): (message: Message) => Promise<CollectorHelperFunctionOutput>;

    /**
     * Check the most recent collection for anything relevant, apply the setting, then clear the collection.
     */
    applyCollectSettings(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Collect a single potential player and verify they're legal to join the scrim.
     * SUCCESS if someone joins, leaves, or needs to ping teammates.
     * WAIT otherwise.
     */
    applyCollectPlayer(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Collect pings from a potential player.
     * SUCCESS unless we fail to find a scrim, in which case we WAIT.
     */
    applyCollectPings(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Collect reactions from anyone who was pinged to join a scrim.
     * SUCCESS if anyone cancels, otherwise WAIT.
     */
    applyConfirmPings(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Collect lobby info from the scrim author.
     * SUCCESS once we have a name, pass, and confirmation.
     * WAIT until we have all three.
     * FAIL if the creator cancels.
     */
    collectLobbyInfo(scrim: ScrimInternal): (message: Message) => Promise<CollectorHelperFunctionOutput>;

    /**
     * Collect replays from anyone in the scrim.
     * SUCCESS once we have a replay for every game in the scrim.
     * WAIT otherwise.
     */
    applyCollectReplays(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Collect confirmation from any scrim player or host.
     * SUCCESS on any reaction.
     */
    confirmReplays(scrim: ScrimInternal): (reaction: MessageReaction, user: User) => Promise<CollectorHelperFunctionOutput>;
}

@injectable()
export class ScrimCollectorService implements IScrimCollectorService {
    @inject(TYPES.ScrimInteralService) scrimInternalService: IScrimInternalService;
    @inject(TYPES.ScrimSetupService) scrimSetupService: IScrimSetupService;
    @inject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    @inject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @inject(TYPES.ReplayFileService) replayFileService: IReplayFileService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;

    collectReaction = (scrim: ScrimInternal, remove = true) => async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        if (remove && reaction.message.channel.type !== "dm") {
            reaction.users.remove(user.id);
        }

        await this.scrimInternalService.pushCollected(scrim, reaction, user);
        return [CollectorHelperExitStatus.WAIT];
    }

    collectMessage = (scrim: ScrimInternal, remove = true) => async (message: Message): Promise<CollectorHelperFunctionOutput> => {
        if (remove && message.deletable) {
            message.delete();
        }

        await this.scrimInternalService.pushCollected(scrim, undefined, undefined, message);
        return [CollectorHelperExitStatus.WAIT];
    }

    applyCollectSettings = async (scrim: ScrimInternal): Promise<boolean> => {
        const collected = (await this.scrimInternalService.getCollected(scrim))[0];
        if (!collected.emoji || !collected.user) {
            return false;
        }

        // TODO: This can probably be a map or something
        // It's currently bad but it works so I haven't fixed it yet.
        switch (collected.emoji.name) {
            case `${Unicode.CHECKMARK_GREEN}`: { 
                const setupMessage = await this.scrimInternalService.getSetupMessage(scrim);
                if (!setupMessage) {
                    await this.scrimInternalService.setCancel(scrim, "Could not locate the setup message.");
                    return false;
                }
                this.scrimSetupService.prepareConfirmationEmbed(setupMessage);
                await this.scrimInternalService.setCollectConfirmationFrom(
                    scrim,
                    [await this.playerService.getPlayerByDiscordId(scrim.hostDiscordId)]
                );
                break;
            }

            case `${Unicode.CANCEL}`:
                await this.scrimInternalService.setCancel(scrim, "You have cancelled this scrim initialization.");
                break;

            case `${Unicode.CHECKMARK_BLUE}`:
                if (scrim.collectConfirmationFrom.length) {
                    await this.scrimInternalService.collectConfirmation(
                        scrim,
                        await this.playerService.getPlayerByDiscordId(collected.user.id)
                    );
                }
                break;

            case `${Unicode.NUM_TWO}`:
                await this.scrimInternalService.setModeIfLegal(scrim, Mode.DOUBLES);
                break;

            case `${Unicode.NUM_THREE}`:
                await this.scrimInternalService.setModeIfLegal(scrim, Mode.STANDARD);
                break;

            case `${Unicode.NUM_FIVE}`:
                await this.scrimInternalService.setNumGames(scrim, 5);
                break;

            case `${Unicode.NUM_SEVEN}`:
                await this.scrimInternalService.setNumGames(scrim, 7);
                break;

            case `${Unicode.HANDS_HANDSHAKE}`:
                await this.scrimInternalService.setTypeIfLegal(scrim, ScrimType.CASUAL);
                break;

            case `${Unicode.HANDS_MUSCLE}`:
                await this.scrimInternalService.setTypeIfLegal(scrim, ScrimType.COMPETITIVE);
                break;

            case `${Unicode.LETTER_ABCD}`:
                await this.scrimInternalService.setTypeIfLegal(scrim, ScrimType.ROUND_ROBIN);
                break;

            case `${Unicode.CREDIT_CARD}`:
                await this.scrimInternalService.setIsHostedIfLegal(scrim, !scrim.isHostedByAuthor);
                break;

            case `${Unicode.LETTER_F}`:
                await this.scrimInternalService.setLeagueIfLegal(scrim, League.FOUNDATION);
                break;

            case `${Unicode.LETTER_A}`:
                await this.scrimInternalService.setLeagueIfLegal(scrim, League.ACADEMY);
                break;

            case `${Unicode.LETTER_C}`:
                await this.scrimInternalService.setLeagueIfLegal(scrim, League.CHAMPION);
                break;

            case `${Unicode.LETTER_M}`:
                await this.scrimInternalService.setLeagueIfLegal(scrim, League.MASTER);
                break;

            case `${Unicode.LETTER_P}`:
                await this.scrimInternalService.setLeagueIfLegal(scrim, League.PREMIER);
                break;

            case `${Unicode.NUM_ONE}`:
                await this.scrimInternalService.setModeIfLegal(scrim, Mode.SOLO);
                break;
        }

        return await this.scrimInternalService.clearCollected(scrim);
    }

    applyCollectPlayer = async (scrim: ScrimInternal): Promise<boolean> => {
        const collected = (await this.scrimInternalService.getCollected(scrim))[0];
        if (!collected.emoji || !collected.user) {
            return false;
        }

        await this.scrimInternalService.setLastReactor(scrim, collected.user.id);
        const player = await this.playerService.getPlayerByDiscordId(collected.user.id);
        switch (collected.emoji.name) {
            // Solo-queue
            case `${Unicode.CHECKMARK_GREEN}`: {
                if (scrim.isHostedByAuthor && scrim.hostDiscordId === player.discordId) {
                    await this.scrimInternalService.setCollectPingsFrom(scrim, player, false);
                    break;
                }

                if (await this.scrimManagerService.isQueued(player.discordId)) {
                    await collected.user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You may only join one scrim at a time.", false));
                    return false;
                }

                if (!(await this.scrimInternalService.isLeagueAllowedToJoin(scrim, player))) {
                    await collected.user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You may only join scrims of your own league.", false));
                    return false;
                }

                if (await this.scrimInternalService.addPlayer(scrim, player)) {
                    await collected.user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You have joined this scrim."));
                }
                break;
            }

            // Team-queue
            case `${Unicode.CHECKMARK_BLUE}`: {
                if (scrim.isHostedByAuthor && scrim.hostDiscordId === player.discordId) {
                    await this.scrimInternalService.setCollectPingsFrom(scrim, player);
                    break;
                }

                if (scrim.scrimType === ScrimType.CASUAL ||
                    scrim.scrimType === ScrimType.COMPETITIVE) {
                    // Ensure that if the player is queued already, that it's in this scrim.
                    // This way, players who join a scrim can add teammates after the fact.
                    // If we didn't do this, we'd have to figure out how scrim creators could
                    // generate their teams in DMs, which is certainly doable but would be more complicated
                    // than just having them react to their scrim and ping their teammates.
                    if (await this.scrimManagerService.isQueued(player.discordId) &&
                        !(await this.scrimInternalService.isQueued(scrim, player))) {
                        await collected.user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You may only join one scrim at a time.", false));
                        return false;
                    }

                    if (!(await this.scrimInternalService.isLeagueAllowedToJoin(scrim, player))) {
                        await collected.user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You may only join scrims of your own league.", false));
                        return false;
                    }

                    await this.scrimInternalService.setCollectPingsFrom(scrim, player);
                }
                break;
            }

            // Leave queue
            case `${Unicode.CANCEL}`: {
                if (scrim.isHostedByAuthor && scrim.hostDiscordId === player.discordId) {
                    await collected.user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You have closed this scrim."));
                    await this.scrimInternalService.setCancel(scrim, "This scrim has been closed by the host.");
                    break;
                }

                if (await this.scrimInternalService.isQueued(scrim, player)) {
                    const team = await this.scrimInternalService.getTeamByPlayer(scrim, player);
                    if (team) {
                        for (const teammate of team) {
                            this.discordClient.users.cache.get(teammate.discordId)
                                ?.send(await this.scrimQueuingService.getGenericEmbed(
                                    scrim,
                                    "Your team has been removed from your scrim because one of your teammates left."
                                ));
                        }
                    }
                    await this.scrimInternalService.removeTeamAndPlayersByPlayer(scrim, player);
                    await collected.user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You have left this scrim."));
                }
                break;
            }
        }

        return await this.scrimInternalService.clearCollected(scrim);
    }

    applyCollectPings = async (scrim: ScrimInternal): Promise<boolean> => {
        const collected = (await this.scrimInternalService.getCollected(scrim))[0];
        if (!collected.message) {
            return false;
        }
        await this.scrimInternalService.setLastReactor(scrim, collected.message.author.id);

        // If we fail to understand any of the mentions, don't accept anyone.
        const playerDiscordIds = collected.message.mentions.members?.map(e => e.id);
        if (!playerDiscordIds || !playerDiscordIds.length) {
            collected.message.reply("I couldn't figure out who you pinged.")
                .then(m => {
                    if (m.deletable) {
                        m.delete({timeout: 5000});
                    }
                });
            return await this.cleanCollectPings(scrim, collected.message);
        }

        // Stop if the pinger already has a team.
        // If the pinger is already queued, we want to remove them
        // so that all the following verifications count the potential new team properly.
        // We remember that they were queued and add them back if necessary after the confirmation collector.
        const pingerPlayer = await this.playerService.getPlayerByDiscordId(collected.message.author.id);
        const pingerIsQueued = await this.scrimInternalService.isQueued(scrim, pingerPlayer);
        if (pingerIsQueued) {
            if (await this.scrimInternalService.getTeamByPlayer(scrim, pingerPlayer)) {
                collected.message.reply("You already have a team in this scrim. Please leave the queue before joining with a new team.")
                    .then(m => {
                        if (m.deletable) {
                            m.delete({timeout: 5000});
                        }
                    });
                return await this.cleanCollectPings(scrim, collected.message);
            }

            await this.scrimInternalService.removePlayer(scrim, pingerPlayer);
        }
        const pingerWillPlay = !(scrim.isHostedByAuthor && pingerPlayer.discordId === scrim.hostDiscordId);

        // Stop if anyone is already queued.
        const isQueued = await Promise.all(
            playerDiscordIds.map(async id => this.scrimManagerService.isQueued(id))
        );
        if (isQueued.some(e => e)) {
            collected.message.reply("You pinged somebody who is already queued in a scrim.")
                .then(m => {
                    if (m.deletable) {
                        m.delete({timeout: 5000});
                    }
                });
            return await this.cleanCollectPings(scrim, collected.message, pingerPlayer, pingerIsQueued);
        }

        // Stop if there are too few remaining spots.
        if (playerDiscordIds.length > await this.scrimInternalService.getSpotsRemaining(scrim)) {
            collected.message.reply("There aren't enough spots left for this team.")
                .then(m => {
                    if (m.deletable) {
                        m.delete({timeout: 5000});
                    }
                });
            return await this.cleanCollectPings(scrim, collected.message, pingerPlayer, pingerIsQueued);
        }

        // Stop if the players are being added as a team, and one team can't hold all the players.
        if (scrim.collectPingsAsTeam && (pingerWillPlay ? playerDiscordIds.length + 1 : playerDiscordIds.length) > modeToInt(scrim.mode)) {
            collected.message.reply(`You pinged too many teammates for ${modeToString(scrim.mode)}.`)
                .then(m => {
                    if (m.deletable) {
                        m.delete({timeout: 5000});
                    }
                });
            return await this.cleanCollectPings(scrim, collected.message, pingerPlayer, pingerIsQueued);
        }

        // Stop if anyone is not a player.
        // We try -> catch this because getPlayerByDiscordId throws an error if it fails.
        // We don't want to kill the scrim process if that fails, we just want to go back to collecting reactions.
        let players;
        try {
            players = await Promise.all(
                playerDiscordIds.map(async (id) => await this.playerService.getPlayerByDiscordId(id))
            );
        } catch (e) {
            collected.message.reply("You pinged somebody who is not a player or Free Agent.")
                .then(m => {
                    if (m.deletable) {
                        m.delete({timeout: 5000});
                    }
                });
            await this.dls.reportException(e, "Invalid ping detected while trying to queue with team!");
            return await this.cleanCollectPings(scrim, collected.message, pingerPlayer, pingerIsQueued);
        }


        // Stop if someone is in the wrong league and this isn't casual.
        const isCorrectLeague = await Promise.all(
            players.map(e => this.scrimInternalService.isLeagueAllowedToJoin(scrim, e))
        );
        if (isCorrectLeague.some(e => !e)) {
            collected.message.reply("You pinged somebody who is in the wrong league.")
                .then(m => {
                    if (m.deletable) {
                        m.delete({ timeout: 5000 });
                    }
                });
            return await this.cleanCollectPings(scrim, collected.message, pingerPlayer, pingerIsQueued);
        }

        // If something weird happens, tell the pinger
        // this shouldn't be an issue but hey who knows
        if (!(await this.scrimInternalService.setCollectConfirmationFrom(scrim, players))) {
            collected.message.reply("There was an unknown error adding your team to this scrim.")
                .then(m => {
                    if (m.deletable) {
                        m.delete({timeout: 5000});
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
            await this.dls.debug(`${pingerPlayer.name}`,"DEBUG: Adding pinger player to hasConfirmed");
            scrim.hasConfirmed.push(pingerPlayer.discordId);
            await this.scrimManagerService.saveScrim(scrim);
        }

        return await this.cleanCollectPings(scrim, collected.message, pingerPlayer, pingerIsQueued);
    }

    applyConfirmPings = async (scrim: ScrimInternal): Promise<boolean> => {
        const collected = (await this.scrimInternalService.getCollected(scrim));
        if (!collected.length) {
            return false;
        }

        // For each reaction collection, confirm it in the scrim
        for (const col of collected) { 
            if (!col.emoji || !col.user) { 
                continue;
            }
            await this.dls.debug(`${col.emoji.name} | ${col.user.username}`, "DEBUG: confirmPings");
            if (col.emoji.name === `${Unicode.CHECKMARK_GREEN}`) {
                await this.scrimInternalService.collectConfirmation(scrim, await this.playerService.getPlayerByDiscordId(col.user.id));
            }
        }

        // If everyone confirmed, add the players to the queue.
        if (!scrim.collectConfirmationFrom.length) {
            const players = await Promise.all(
                scrim.hasConfirmed.map(e => this.playerService.getPlayerByDiscordId(e))
            );
            await this.dls.debug(`\`\`\`${players.map(p => p.name).join("\n")}\`\`\``, "DEBUG: Adding players to scrim");

            const added = scrim.collectPingsAsTeam
                ? await this.scrimInternalService.addPlayersAsTeamIfLegal(scrim, players)
                : await this.scrimInternalService.addPlayers(scrim, players);

            // TODO: this code is also called in the elsewhere. 
            // Should find a better home for this so it isn't lost.
            if (added) {
                await Promise.all(players.map(async e => {
                    this.discordClient.users.cache.get(e.discordId)
                        ?.send(await this.scrimQueuingService.getGenericEmbed(
                            scrim,
                            "You have joined this scrim."
                        ));
                }));
            }
        }

        // Clear out all our settings before going back into the queue loop.
        await this.scrimInternalService.clearPingsMessage(scrim);
        await this.scrimInternalService.clearCollectPingsFrom(scrim);
        await this.scrimInternalService.clearCollectConfirmationFrom(scrim);

        return await this.scrimInternalService.clearCollected(scrim);
    }

    confirmReplays = (scrim: ScrimInternal) => async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        await this.dls.debug(`${reaction.emoji.name} | ${user.username}`, "DEBUG: confirmPings");
        if (reaction.message.channel.type !== "dm") {
            await reaction.users.remove(user.id);
        }

        switch (reaction.emoji.name) {
            // If we exit out of this without all the confirmations, none go through.
            // So success on cancel is what we want.
            case `${Unicode.CANCEL}`:
                return [CollectorHelperExitStatus.SUCCESS];

            case `${Unicode.CHECKMARK_GREEN}`: {
                await this.scrimInternalService.collectConfirmation(scrim, await this.playerService.getPlayerByDiscordId(user.id));
                return [CollectorHelperExitStatus.SUCCESS];
            }
        }

        return [CollectorHelperExitStatus.WAIT];
    }

    collectLobbyInfo = (scrim: ScrimInternal) => async (message: Message): Promise<CollectorHelperFunctionOutput> => {
        if (message.deletable) {
            message.delete();
        }

        // If there's no lobby name, we just got the lobby name.
        // Set it, edit the embed, return.
        if (!scrim.lobbyName) {
            await this.scrimInternalService.setLobbyName(scrim, message.content);
            await (await this.scrimInternalService.getLobbyMessage(scrim))
                ?.edit(await this.scrimPendingService.getLobbyCollectionEmbed(scrim));
            return [CollectorHelperExitStatus.WAIT];
        }


        // If there's no lobby pass, we just got the lobby pass.
        // Set it, edit the embed, return.
        if (!scrim.lobbyPass) {
            await this.scrimInternalService.setLobbyPass(scrim, message.content);
            await (await this.scrimInternalService.getLobbyMessage(scrim))
                ?.edit(await this.scrimPendingService.getLobbyCollectionEmbed(scrim));
            return [CollectorHelperExitStatus.WAIT];
        }

        // If we have the name and pass, this is the confirmation we asked for.
        // Edit the embed one last time with teams and game rotation.
        await (await this.scrimInternalService.getLobbyMessage(scrim))
            ?.edit(await this.scrimPendingService.getLobbyCollectionEmbed(scrim));
        if (["yes", "ye", "y"].includes(message.content)) {
            return [CollectorHelperExitStatus.SUCCESS];
        }
        return [CollectorHelperExitStatus.FAIL];
    }

    applyCollectReplays = async (scrim: ScrimInternal): Promise<boolean> => {
        const collected = (await this.scrimInternalService.getCollected(scrim));
        if (!collected.length) {
            return false;
        }

        for (const col of collected) { 
            if (!col.message) { 
                continue;
            }

            // Stop if there are too many files or no files.
            await this.dls.debug(`
Previously uploaded responses:
\`\`\`
${JSON.stringify(scrim.replayUploadResponses, null, 2)}
\`\`\`
Expected Number of Responses: \`${scrim.replayFilesCollected}\`
`, "DEBUG: Collecting replays...");
            if (!col.message.attachments.size) {
                continue;
            }
            if ((await this.scrimInternalService.getNumGames(scrim) - scrim.replayFilesCollected) < col.message.attachments.size) {
                col.message.reply(await this.scrimQueuingService.getGenericEmbed(scrim, "You uploaded more files than this scrim needs."))
                    .then(m => {
                        if (m.deletable) {
                            m.delete({timeout: 5000});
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
                    this.replayFileService.uploadReplayFile(
                        attachment.url, directory, attachment.name, attachment.size
                    )
                );
            }

            await this.scrimInternalService.addReplaysCollected(scrim, uploadDataPromises.length);
            let reply: Promise<Message> | undefined = undefined;

            // If there's only 1 attachment, then we may have just been spammed messages, react instead of pinging.
            // Otherwise, tell them how many replays we got.
            if (col.message.attachments.size === 1) {
                col.message.react(`${Unicode.CHECKMARK_GREEN}`);
            } else {
                reply = col.message.reply(
                    await this.scrimQueuingService.getGenericEmbed(
                        scrim,
                        `${uploadDataPromises.length} files are being uploaded and processed.\nThis message will be deleted after they are done.`
                    ));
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
                            m.delete({timeout: 1000});
                        }
                    });
                }

                await this.scrimInternalService.pushReplayUploadResponses(scrim, uploadData.map(e => e.ballchasing));
            } catch (error) {
                await this.dls.debug(`\`\`\`${error.message}\n${error.stack}\`\`\``, "Ballchasing API Error");
                throw error;
            }
        }

        return await this.scrimInternalService.clearCollected(scrim);
    }

    /**
     * If we need to collect confirmation, set our pings message.
     * Otherwise, add the player back to the scrim if needed and clean up.
     */
    private cleanCollectPings = async (scrim: ScrimInternal, message: Message, pingerPlayer?: Player, pingerIsQueued?: boolean): Promise<boolean> => {
        await this.dls.debug(`${pingerPlayer?.name ?? "No Pinger Player"}\n${pingerIsQueued ?? "No Pinger Player"}
Collect Confirmation From
\`\`\`${JSON.stringify(scrim.collectConfirmationFrom, null, 2)}\`\`\`
Currently Queued Players
\`\`\`${JSON.stringify(scrim.playerDiscordIds, null, 2)}\`\`\`
Currently have confirmation from
\`\`\`${JSON.stringify(scrim.hasConfirmed, null, 2)}\`\`\``, "DEBUG: cleanCollectPings");
        if (await this.scrimInternalService.getCollectConfirmationFrom(scrim)) {
            await this.scrimInternalService.setPingsMessage(scrim, message);
        } else {
            if (message.deletable) {
                message.delete();
            }
            if (pingerPlayer && pingerIsQueued) {
                await this.scrimInternalService.addPlayer(scrim, pingerPlayer);
            }
            await this.scrimInternalService.clearCollectPingsFrom(scrim);
        }

        return true;
    }
}