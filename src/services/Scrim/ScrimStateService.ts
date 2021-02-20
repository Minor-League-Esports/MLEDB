import {Client, Message, MessageReaction, Snowflake, User} from "discord.js";
import {inject, injectable} from "inversify";
import {CollectorType, MultiMessageCollectorHelper} from "../../bot/helpers/CollectorHelpers";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../models/internal/Scrim/ScrimState";
import {TYPES} from "../types";
import {IScrimChannelService} from "./ScrimChannelService";
import {IScrimCollectorService} from "./ScrimCollectorService";
import {IScrimManagerService} from "./ScrimManagerService";
import {IScrimPendingService} from "./ScrimPendingService";
import {IScrimQueuingService} from "./ScrimQueuingService";
import {IScrimInternalService} from "./ScrimInternalService";
import {IScrimSetupService} from "./ScrimSetupService";
import {IPlayerService} from "../Player/PlayerService";
import {Player} from "../../models/db/Player/Player.type";
import {ScrimType} from "../../models/db/Enums/ScrimType";
import {IBallchasingService} from "../Ballchasing/BallchasingService";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import {Mode} from "../../models/db/Enums/Mode";
import {ScheduledQueue} from "../../jobs/helpers";
import {JobsOptions} from "bullmq";

export interface IScrimStateService {
    onReady: () => Promise<void>;

    start: (scrim: ScrimInternal, state?: ScrimState) => Promise<void>;

    set: (scrim: ScrimInternal, state: ScrimState) => Promise<void>;

    checkSettings: (scrim: ScrimInternal) => Promise<void>;

    collectSettings: (scrim: ScrimInternal) => Promise<void>;

    checkPlayers: (scrim: ScrimInternal) => Promise<void>;

    collectPlayers: (scrim: ScrimInternal) => Promise<void>;
    
    collectPings: (scrim: ScrimInternal) => Promise<void>;

    confirmPings: (scrim: ScrimInternal) => Promise<void>;

    full: (scrim: ScrimInternal) => Promise<void>;

    empty: (scrim: ScrimInternal) => Promise<void>;

    checkLobbyInfo: (scrim: ScrimInternal) => Promise<void>;

    collectLobbyInfo: (scrim: ScrimInternal) => Promise<void>;

    checkReplays: (scrim: ScrimInternal) => Promise<void>;
    
    collectReplays: (scrim: ScrimInternal) => Promise<void>;
    
    pullReplays: (scrim: ScrimInternal) => Promise<void>;
    
    confirmReplays: (scrim: ScrimInternal) => Promise<void>;
    
    done: (scrim: ScrimInternal) => Promise<void>;

    awaitingReplays: (scrim: ScrimInternal) => Promise<void>;
}

@injectable()
export class ScrimStateService implements IScrimStateService {
    @inject(TYPES.ScrimInteralService) scrimInternalService: IScrimInternalService;
    @inject(TYPES.ScrimCollectorService) scrimCollectorService: IScrimCollectorService;
    @inject(TYPES.ScrimSetupService) scrimSetupService: IScrimSetupService;
    @inject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    @inject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;
    @inject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;

    scrimQueue: ScheduledQueue;
    scrimQueuePromise: Promise<void>;
    constructor() {
        this.scrimQueuePromise = import("../../jobs/Scrim/Scrim.Queue").then(({ScrimQueue}) => {
            this.scrimQueue = ScrimQueue;
        });
    }

    onReady = async (): Promise<void> => {
        this.dls.log("Initializing scrims...");

        const scrims = await this.scrimManagerService.getAllScrims();
        for (const scrim of scrims) {
            try {
                this.dls.log(`Re-starting scrim by ${(await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId)).name}...`);
                await this.start(scrim, scrim.state);
            } catch (e) {
                this.dls.error("An error has occured while attempting to start a scrim recovered from Redis", e);
            }
        }

        scrims.length
            ? this.dls.log("Finished initializing scrims.")
            : this.dls.log("No scrims found.");
    }

    start = async (scrim: ScrimInternal, state = ScrimState.CHECK_SETTINGS): Promise<void> => {
        switch (state) {
            case ScrimState.CHECK_SETTINGS:
            case ScrimState.COLLECT_SETTINGS:
                return await this.set(scrim, ScrimState.CHECK_SETTINGS);

            case ScrimState.CHECK_PLAYERS:
            case ScrimState.COLLECT_PLAYERS:
            case ScrimState.COLLECT_PINGS:
            case ScrimState.FULL:
            case ScrimState.EMPTY:
                // We set this because it has to be set to something in order to not time out the collector
                await this.scrimInternalService.setLastReactor(scrim, scrim.hostDiscordId);
                return await this.set(scrim, ScrimState.CHECK_PLAYERS);

            case ScrimState.CHECK_LOBBY_INFO:
            case ScrimState.COLLECT_LOBBY_INFO:
                return await this.set(scrim, ScrimState.CHECK_LOBBY_INFO);

            case ScrimState.CHECK_REPLAYS:
            case ScrimState.AWAITING_REPLAYS:
            case ScrimState.COLLECT_REPLAYS:
            case ScrimState.CONFIRM_REPLAYS:
            case ScrimState.PULL_REPLAYS:
                return await this.set(scrim, ScrimState.CHECK_REPLAYS);

            case ScrimState.DONE:
            case ScrimState.CANCEL:
                return await this.set(scrim, state);

            default:
                await this.scrimInternalService.setCancel(scrim, "Initialization error, cancelling scrim.");
                return await this.set(scrim, ScrimState.CANCEL);
        }
    }

    set = async (scrim: ScrimInternal, state: ScrimState): Promise<void> => {
        // If something somewhere set a cancel reason, 
        // inform every player of the reason,
        // then force the ScrimState to be DONE.
        if (scrim.cancel) {
            for (const playerDiscordId of scrim.playerDiscordIds) {
                await this.discordClient.users.cache.get(playerDiscordId)
                    ?.send(await this.scrimQueuingService.getGenericEmbed(scrim, scrim.cancel));
            }
            state = ScrimState.DONE;
        }

        await this.scrimInternalService.setState(scrim, state);
        await this.scrimQueuePromise;
        this.scrimQueue.queue.add(state, scrim, this.getJobsOpts(state));
    }

    getJobsOpts = (state: ScrimState): JobsOptions => { 
        switch (state) {
            // 10 attempts at 30 seconds exponential back off means we'll try for about 4 hours and 20 minutes.
            // It's rather long because it's not uncommon for Ballchasing to have some downtime.
            // I promise the 4:20 thing was a coincidence. 
            case ScrimState.CHECK_REPLAYS:
            case ScrimState.PULL_REPLAYS:
                return {
                    attempts: 10,
                    backoff: {
                        type: "exponential",
                        delay: 30000
                    }
                };
            
            default:
                return {};
        }
    }

    /**
     * Send / update the setupMessage
     * Apply new settings
     * Go to confirmation
     */
    checkSettings = async (scrim: ScrimInternal): Promise<void> => {        
        // Send the settings message if we haven't already.
        let setupMessage = await this.scrimInternalService.getSetupMessage(scrim);
        if (!setupMessage) {
            setupMessage = await (this.discordClient.users.cache.get(scrim.authorDiscordId))
                ?.send(await this.scrimSetupService.getSetupEmbed(scrim)) as Message;
            await this.scrimInternalService.setSetupMessage(scrim, setupMessage);
            this.scrimSetupService.prepareSetupEmbed(scrim, setupMessage);
        }

        // Check if we have a collected reaction, and apply the relevant setting.
        for (const col of await this.scrimInternalService.getCollected(scrim)) {
            if (col.emoji && col.user) {
                await this.scrimCollectorService.applyCollectSettings(scrim);
            }
        }

        // Update the settings message if necessary.
        if (scrim.isDirty) {
            await setupMessage.edit(await this.scrimSetupService.getSetupEmbed(scrim));
            await this.scrimInternalService.clean(scrim);
        }

        // This means the last collection was the "I'm Done" collection,
        // So edit the embed to tell them how to confirm.
        if (scrim.collectConfirmationFrom.length) {
            await setupMessage.edit(await this.scrimSetupService.getConfirmationEmbed(scrim));
        }

        // This means they have confirmed, so prepare to move on to collecting players.
        if (scrim.hasConfirmed.length) { 
            // Set the time and make sure we don't need confirmation
            await this.scrimInternalService.setCreatedTime(scrim);
            await this.scrimInternalService.clearCollectConfirmationFrom(scrim);

            // Hosted scrims mean the author is not a player
            if (scrim.isHostedByAuthor) {
                await this.scrimInternalService.removePlayer(
                    scrim,
                    await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId)
                );
            }

            // Don't send a new DM, just edit the one we've been using
            (await this.scrimInternalService.getSetupMessage(scrim))
                ?.edit(await this.scrimSetupService.getCompleteEmbed(scrim));

            // Save the current settings for next time the author queues
            await this.scrimManagerService.saveScrimSettings(scrim);

            await this.set(scrim, ScrimState.CHECK_PLAYERS);
            return;
        }

        // We need more settings.
        // We make it here if we need confirmation, as well.
        await this.set(scrim, ScrimState.COLLECT_SETTINGS);
    }

    /**
     * Collect a single reaction, then use .finally() to set the scrim state back to check settings.
     */
    collectSettings = async (scrim: ScrimInternal): Promise<void> => {
        const setupMessage = await this.scrimInternalService.getSetupMessage(scrim);
        if (!setupMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the setup message.");
            return;
        }

        const collector = new MultiMessageCollectorHelper(setupMessage);
        collector.add(this.scrimCollectorService.collectReaction(scrim), {
            collectorType: CollectorType.REACTION,
            timeout: 900000, // 15 minutes
            max: 1,
            filter: (reaction: MessageReaction, user: User) => !user.bot
        });
        collector.finally(async () => {
            // Ensure that round robin games have the correct number
            if (scrim.scrimType === ScrimType.ROUND_ROBIN) {
                if (scrim.mode === Mode.DOUBLES) {
                    await this.scrimInternalService.setNumGames(scrim, 3);
                } else {
                    await this.scrimInternalService.setNumGames(scrim, 4);
                }
            }

            await this.set(scrim, ScrimState.CHECK_SETTINGS);
        });
        collector.start();
    }

    /**
     * Cycle through the collection of players until we are full or empty.
     */
    checkPlayers = async (scrim: ScrimInternal): Promise<void> => {
        // We need to prep the queue message if it doesn't exist
        let queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!queueMessage) {
            queueMessage = await (await this.scrimChannelService.getScrimChannel())
                .send(await this.scrimQueuingService.getQueuingEmbed(scrim));
            await this.scrimInternalService.setQueueMessage(scrim, queueMessage);
            this.scrimQueuingService.setupQueuingEmbed(scrim, queueMessage);
        }

        // Check if we have any collections, and apply relevant settings.
        const collected = await this.scrimInternalService.getCollected(scrim);
        if (collected.length) { 
            switch (scrim.lastState) { 
                case ScrimState.CONFIRM_PINGS:
                    await this.scrimCollectorService.applyConfirmPings(scrim);
                    break;
                
                case ScrimState.COLLECT_PINGS:
                    await this.scrimCollectorService.applyCollectPings(scrim);
                    break;
                
                case ScrimState.COLLECT_PLAYERS:
                    await this.scrimCollectorService.applyCollectPlayer(scrim);
                    break;
            }
        }

        // Get confirmation if we already have the pings, otherwise get the pings.
        // getCollectConfirmationFrom clears both of these fields when it's done.
        if (await this.scrimInternalService.getCollectPingsFrom(scrim)) {
            await this.scrimInternalService.getCollectConfirmationFrom(scrim)
                ? await this.set(scrim, ScrimState.CONFIRM_PINGS)
                : await this.set(scrim, ScrimState.COLLECT_PINGS);
            return;
        }

        // Update the queue message if necessary.
        if (scrim.isDirty) {
            await queueMessage.edit(await this.scrimQueuingService.getQueuingEmbed(scrim));
            await this.scrimInternalService.clean(scrim);
        }

        // We only care about the scrim being empty if we're not hosted
        if (!scrim.isHostedByAuthor &&
            await this.scrimInternalService.isEmpty(scrim)) {
            await this.set(scrim, ScrimState.EMPTY);
            return;
        }

        // We need to reset the host if they left
        // We could also do this in the following if statement to save some checks,
        // but I do it here because we don't know if other things case about having a working host.
        await this.scrimInternalService.setRandomHostIfNeeded(scrim);

        // If we're full, move on.
        if (await this.scrimInternalService.isFull(scrim)) {
            await this.scrimInternalService.clearCollectConfirmationFrom(scrim);
            await this.scrimInternalService.clearCollectPingsFrom(scrim);
            await this.set(scrim, ScrimState.FULL);
            return;
        }

        // lastReactor gets set whenever someone joins or leaves,
        // If lastReactor is not set when we reach this, that means the
        // COLLECT_PLAYERS collector timed out, and we want to cancel
        if (scrim.lastReactor) {
            await this.scrimInternalService.clearLastReactor(scrim);
            await this.set(scrim, ScrimState.COLLECT_PLAYERS);
            return;
        }

        // If we're here, that means the collector timed out and ran .finally()
        // Since it timed out, we stop.
        await this.scrimInternalService.setCancel(scrim, "Your scrim has been cancelled due to timing out.");
        await this.set(scrim, ScrimState.CANCEL);
    }

    /**
     * Collect a single reaction, then use .finally() to set the scrim state back to check settings.
     */
    collectPlayers = async (scrim: ScrimInternal): Promise<void> => {
        const queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!queueMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the queue message.");
            return;
        }

        const collector = new MultiMessageCollectorHelper(queueMessage);
        collector.add(this.scrimCollectorService.collectReaction(scrim), {
            collectorType: CollectorType.REACTION,
            timeout: 3600000, // 60 minutes
            max: 1,
            filter: (reaction: MessageReaction, user: User) => !user.bot
        });
        collector.finally(async () => {
            await this.set(scrim,ScrimState.CHECK_PLAYERS);
        });
        collector.start();
    }

    /**
     * Ping the reactor asking for them to ping their teammates.
     * Collect a single reaction, then use .finally() to set the scrim state back to check settings.
     */
    collectPings = async (scrim: ScrimInternal): Promise<void> => {
        const queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!queueMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the queue message.");
            return;
        }

        const pingedUser = await this.scrimInternalService.getCollectPingsFrom(scrim);
        if (!pingedUser) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate pinged user.");
            return;
        }

        const pingsMessage = await queueMessage.channel
            .send({
                content: `<@${pingedUser.discordId}>`,
                embed: await this.scrimQueuingService.getGenericEmbed(
                    scrim,
                    "Please send a single message, pinging every player you want to add to this scrim.",
                    false
                )
            });

        const collector = new MultiMessageCollectorHelper(pingsMessage);
        collector.add(this.scrimCollectorService.collectMessage(scrim, false), {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: pingsMessage,
            timeout: 30000, // 30 seconds
            max: 1,
            filter: (m: Message) => m.author.id === pingedUser.discordId,
        });
        collector.finally(async () => {
            if (pingsMessage.deletable) {
                pingsMessage.delete();
            }
            await this.set(scrim, ScrimState.CHECK_PLAYERS);
        });
        collector.start();
    }

    /**
     * Open a collector for confirmations from every player pinged to join a scrim.
     * Collect every reaction, and check after each one to see if we can run .finally()
     * This is a single collector for every reaction because we can't be certain we don't receive rapid collections.
     */
    confirmPings = async (scrim: ScrimInternal): Promise<void> => {
        const pingsMessage = await this.scrimInternalService.getPingsMessage(scrim);
        if (!pingsMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the pings message.");
            return;
        }

        const confirmationMessage = await pingsMessage.channel.send(
            await this.scrimQueuingService.getConfirmPingsEmbed(scrim)
        );
        this.scrimQueuingService.setupConfirmPingsEmbed(confirmationMessage);
        const collectFrom = await this.scrimInternalService.getCollectConfirmationFrom(scrim) as Array<Player>;

        const collector = new MultiMessageCollectorHelper(confirmationMessage);
        collector.add(this.scrimCollectorService.collectReaction(scrim), {
            collectorType: CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: 30000, // 30 seconds
            max: collectFrom.length,
            filter: (reaction: MessageReaction, user: User) => collectFrom.map(e => e.discordId).includes(user.id)
        });
        collector.finally(async () => {
            if (pingsMessage.deletable) {
                pingsMessage.delete();
            }
            if (confirmationMessage.deletable) {
                confirmationMessage.delete();
            }
            await this.set(scrim, ScrimState.CHECK_PLAYERS);
        });
        collector.start();
    }

    full = async (scrim: ScrimInternal): Promise<void> => {
        await this.scrimInternalService.generateTeams(scrim);
        await this.scrimInternalService.generateGameOrder(scrim);
        await this.set(scrim, ScrimState.CHECK_LOBBY_INFO);
    }

    empty = async (scrim: ScrimInternal): Promise<void> => {
        await this.scrimInternalService.setCancel(scrim, "Your scrim has been cancelled due to being empty.");
        await this.set(scrim, ScrimState.CANCEL);
    }

    /**
     * If the scrim has no host, generate lobby info.
     * Otherwise, prompt the host for lobby info and let the players know the lobby is being made.
     *
     * If the lobby info is set, send the DM out and go to collecting replays.
     */
    checkLobbyInfo = async (scrim: ScrimInternal): Promise<void> => {
        const queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (queueMessage?.deletable) {
            queueMessage.delete();
        }

        if (!scrim.isHostedByAuthor) {
            await this.scrimInternalService.generateLobbyInfo(scrim);
        } else {
            // If this is the first loop, setup the lobby collection message 
            // and let the players know the lobby is being made.
            if (!(await this.scrimInternalService.getLobbyMessage(scrim))) {
                const lobbyMessage = await this.discordClient.users.cache.get(scrim.hostDiscordId)
                    ?.send(await this.scrimPendingService.getLobbyCollectionEmbed(scrim)) as Message;
                await this.scrimInternalService.setLobbyMessage(scrim, lobbyMessage);

                // Inform the players that the lobby is being created.
                for (const playerDiscordId of scrim.playerDiscordIds) {
                    await this.discordClient.users.cache.get(playerDiscordId)
                        ?.send(await this.scrimPendingService.getLobbyPendingEmbed(scrim));
                }
            }
        }

        if (!scrim.lobbyName || !scrim.lobbyPass) {
            await this.set(scrim, ScrimState.COLLECT_LOBBY_INFO);
            return;
        }

        // send every player the lobby info DM
        // the embed getter parses who gets the "lobby creator" field
        for (const playerDiscordId of scrim.playerDiscordIds) {
            await this.discordClient.users.cache.get(playerDiscordId)
                ?.send(await this.scrimPendingService.getLobbyInfoEmbed(scrim, playerDiscordId));
        }

        // If this is casual then we don't care about replays
        // Otherwise we care about replays
        if (scrim.scrimType === ScrimType.CASUAL) {
            await this.set(scrim, ScrimState.DONE);
            return;
        } else {
            // Send a pending message
            const pendingMessage = await (await this.scrimChannelService.getReportChannel())
                .send(await this.scrimPendingService.getPendingEmbed(scrim));
            await this.scrimInternalService.setPendingMessage(scrim, pendingMessage);
            await this.set(scrim, ScrimState.CHECK_REPLAYS);
        }
    }

    /**
     * Collect the name, pass, and confirmation with 1 collector.
     * If the player does anything except confirm here, the collector fails and the scrim is cancelled.
     */
    collectLobbyInfo = async (scrim: ScrimInternal): Promise<void> => {
        const lobbyMessage = await this.scrimInternalService.getLobbyMessage(scrim);
        if (!lobbyMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the lobby info message.");
            return;
        }

        const collector = new MultiMessageCollectorHelper(lobbyMessage);
        collector.add(this.scrimCollectorService.collectLobbyInfo(scrim), {
            collectorType: CollectorType.MESSAGE,
            filter: (m: Message) => m.author.id === scrim.hostDiscordId,
            timeout: 30000 // 30 seconds
        });
        collector.finally(async () => {
            await this.set(
                await this.scrimManagerService.getScrimBySnowflake(lobbyMessage.id),
                ScrimState.CHECK_LOBBY_INFO
            );
        });
        collector.start();
    }

    /**
     * Every collection made in the file collector creates an un-awaited promise
     * that pushes ballchasing responses whenever we eventually get them back.
     * After all of those collections, we re-check the scrim every 10 seconds.
     *
     * If any replays are errored after processing, scrap our collection and ask for replays again.
     * TODO: Diagnose precisely which replays are needed? Would be big brain to get done.
     */
    checkReplays = async (scrim: ScrimInternal): Promise<void> => {
        // If we have no upload responses, but we've collected replays, 
        // then something went wrong retrieving the uploads.
        if (!scrim.replayUploadResponses.length && scrim.replayFilesCollected) {
            await this.scrimInternalService.setCancel(scrim, "Error uploading replays.");
            await this.scrimManagerService.saveScrim(scrim);
            await this.set(scrim, ScrimState.CANCEL);
            return;
        }

        // Get replays if we don't have them yet.
        const collected = await this.scrimInternalService.getCollected(scrim);
        if (!collected.length && 
            !(await this.scrimInternalService.hasCollectedAllReplays(scrim))) { 
            await this.set(scrim, ScrimState.AWAITING_REPLAYS);
            return;
        }

        // Upload the replays
        if (!(await this.scrimInternalService.hasUploadedAllReplays(scrim))) {
            await this.scrimCollectorService.applyCollectReplays(scrim);
        }

        // If any replays are errored, we need to ask for new replays and restart.
        // Send a message to ping everyone in the scrim asking for replays, and go back to COLLECT_REPLAYS
        let replayErrorMessage = await this.scrimInternalService.getReplayErrorMessage(scrim);
        const errors = (await this.scrimInternalService.getReplayUploadResponses(scrim)).filter(e => !(e.id && e.location)).length;
        if (errors) {
            const replayMessage = await this.scrimInternalService.getReplayMessage(scrim);
            if (!replayMessage) {
                await this.scrimInternalService.setCancel(scrim, "Could not locate the scrim replay message.");
                return;
            }
            if (!replayErrorMessage) {
                replayErrorMessage = await replayMessage.channel
                    .send(`${scrim.playerDiscordIds.map(e => `<@${e}>`).join(", ")}`, {
                        embed: await this.scrimQueuingService.getGenericEmbed(
                            scrim,
                            `${errors} uploaded replay files returned errors from Ballchasing. Please re-upload all replays from this scrim.`
                        )
                    });
                await this.scrimInternalService.setReplayErrorMessage(scrim, replayErrorMessage);
            }

            await this.scrimInternalService.resetReplays(scrim);
            await this.set(scrim, ScrimState.COLLECT_REPLAYS);
            return;
        }

        // If we got here then all the replays are processed and accounted for.
        // We need to get the data back from ballchasing now.
        // This step try...catches itself into going back to CHECK_REPLAYS, 
        // so if it fails we'll end up right here again.
        if (replayErrorMessage?.deletable) {
            replayErrorMessage.delete();
        }
        if (!scrim.seriesReplays.length) {
            await this.set(scrim, ScrimState.PULL_REPLAYS);
            return;
        }

        // Ladies and gentlemen...
        // We got him.
        if (!scrim.collectConfirmationFrom.length &&
            !scrim.hasConfirmed.length) {
            const player = await this.playerService.getPlayerByDiscordId(scrim.submitterDiscordId as Snowflake);
            await this.scrimInternalService.setCollectConfirmationFrom(
                scrim,
                [player]
            );
            await this.set(scrim, ScrimState.CONFIRM_REPLAYS);
            return;
        }

        // If we're back here, that means somebody verified or cancelled.
        // If we got verified, then end it.
        // Otherwise, start the replay process over again.
        if (scrim.hasConfirmed.length) {
            await this.scrimInternalService.clearCollectConfirmationFrom(scrim);
            await this.set(scrim, ScrimState.DONE);
            return;
        } else {
            await this.scrimInternalService.resetReplays(scrim);
            const replayMessage = await this.scrimInternalService.getReplayMessage(scrim);
            if (replayMessage) {
                replayMessage.channel
                    .send(`${scrim.playerDiscordIds.map(e => `<@${e}>`).join(", ")}`, {
                        embed: await this.scrimQueuingService.getGenericEmbed(
                            scrim,
                            "Replays for your scrim have been reset."
                        )
                    });
            }
            await this.set(scrim, ScrimState.CHECK_REPLAYS);
            return;
        }
    }

    /**
     * this happens in a command because we need the command message and passing it down the existing chain is awkward.
     */
    collectReplays = async (scrim: ScrimInternal): Promise<void> => {
        this.dls.log(scrim.state, `${this.discordClient.users.cache.get(scrim.hostDiscordId) ?? ""}`);
    }

    /**
     * Try to download replays and save the data.
     */
    pullReplays = async (scrim: ScrimInternal): Promise<void> => {
        await this.dls.log(`${this.discordClient.users.cache.get(scrim.hostDiscordId) ?? "user not found"}`, scrim.state);
        const uploadResponses = await this.scrimInternalService.getReplayUploadResponses(scrim)
            .catch(async e => { 
                await this.dls.log(`${JSON.stringify(uploadResponses, null, 2)}`, `${scrim.state} - Failed to download or parse replays.`);
                throw e;
            });
        await this.dls.log(`${JSON.stringify(uploadResponses, null, 2)}`);

        const downloads = [];
        for (const upload of uploadResponses) {
            downloads.push(await this.ballchasingService.getReplayStats(upload.id));
        }

        const seriesReplays = await Promise.all(downloads.map(this.ballchasingService.mapReplayStats))
            .catch(async e => {
                await this.dls.log(`${JSON.stringify(uploadResponses, null, 2)}`, "Mapping replay stats");
                throw e;
            });
        console.log(JSON.stringify(`Got the following SeriesReplay objects:\`\`\`${JSON.stringify(seriesReplays, null, 2)}\`\`\``, null, 2));

        const player = await this.scrimInternalService.getSubmitter(scrim);
        if (!player) {
            const e = new Error("Submitter not found.");
            throw e;
        }
        await this.scrimInternalService.setCollectConfirmationFrom(scrim, [player]);
        await this.scrimInternalService.setSeriesReplays(scrim, seriesReplays);
        await this.set(scrim, ScrimState.CHECK_REPLAYS);
    }

    /**
     * Perform internal verifications of replays, then ask for player verification.
     * Go back into the CHECK_REPLAYS loop once finished.
     *
     * TODO: Add internal verifications to ensure all the correct team matchups are there,
     * and that the time stamps at least *partially* make sense.
     */
    confirmReplays = async (scrim: ScrimInternal): Promise<void> => {
        let replayMessage = await this.scrimInternalService.getReplayMessage(scrim);
        if (!replayMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the scrim replay message.");
            return;
        }

        const channel = replayMessage.channel;
        if (replayMessage.deletable) {
            await replayMessage.delete();
        }
        replayMessage = await channel.send(await this.scrimPendingService.getReplayConfirmationEmbed(scrim));

        this.scrimPendingService.setupReplayConfirmationEmbed(replayMessage);
        await this.scrimInternalService.setReplayMessage(scrim, replayMessage);

        const collector = new MultiMessageCollectorHelper(replayMessage);
        collector.add(this.scrimCollectorService.collectReaction(scrim), {
            collectorType: CollectorType.REACTION,
            filter: (reaction: MessageReaction, user: User) => scrim.playerDiscordIds.includes(user.id),
            collectorTarget: replayMessage,
            timeout: 3600000 // 1 hour
        });
        collector.finally(async () => {
            await this.set(scrim, ScrimState.CHECK_REPLAYS);
        });
        collector.start();
    }

    /**
     * Clean up all the messages we left around.
     * Purge the scrim from redis.
     *
     * If we have replay stuff to do:
     * TODO: Generate a Scrim object for the database.
     * TODO: Post replay results somewhere, if available.
     * TODO: Save scrim results to a leaderboard of some kind.
     * TODO: Do scrim points calculations.
     * TODO: Do elo calculations.
     */
    done = async (scrim: ScrimInternal): Promise<void> => {
        const messages = [];

        try {
            messages.push(await this.scrimInternalService.getSetupMessage(scrim));
        } catch (e) {
            await this.dls.reportException(e as Error, "Error encountered cleaning up scrim");
        }
        try {
            messages.push(await this.scrimInternalService.getQueueMessage(scrim));
        } catch (e) {
            await this.dls.reportException(e as Error, "Error encountered cleaning up scrim");
        }
        try {
            messages.push(await this.scrimInternalService.getPendingMessage(scrim));
        } catch (e) {
            await this.dls.reportException(e as Error, "Error encountered cleaning up scrim");
        }
        try {
            messages.push(await this.scrimInternalService.getLobbyMessage(scrim));
        } catch (e) {
            await this.dls.reportException(e as Error, "Error encountered cleaning up scrim");
        }
        try {
            messages.push(await this.scrimInternalService.getReplayMessage(scrim));
        } catch (e) {
            await this.dls.reportException(e as Error, "Error encountered cleaning up scrim");
        }
        try {
            messages.push(await this.scrimInternalService.getReplayErrorMessage(scrim));
        } catch (e) {
            await this.dls.reportException(e as Error, "Error encountered cleaning up scrim");
        }

        messages.forEach(m => {
            if (m?.deletable) {
                m.delete();
            }
        });

        // Inform the players that the scrim is finished.
        for (const playerDiscordId of scrim.playerDiscordIds) {
            await this.discordClient.users.cache.get(playerDiscordId)
                ?.send(await this.scrimQueuingService.getGenericEmbed(
                    scrim,
                    "Your scrim is complete."
                ));
        }

        await this.scrimManagerService.purgeScrim(scrim);
    }

    awaitingReplays = async (scrim: ScrimInternal): Promise<void> => { 
        await this.scrimManagerService.saveScrim(scrim);
    }
}