import {Client, Message, MessageReaction, User} from "discord.js";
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
import {ScrimType} from "../../models/internal/Scrim/ScrimType";
import {IBallchasingService} from "../Ballchasing/BallchasingService";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import {Mode} from "../../models/db/Enums/Mode";
import {ScheduledQueue} from "../../jobs/helpers";



export interface IScrimStateService {
    onReady: () => Promise<void>;
    start: (scrim: ScrimInternal, state?: ScrimState) => Promise<void>;
    set: (scrim: ScrimInternal, state: ScrimState) => Promise<void>;
    goToCollectSettings: (scrim: ScrimInternal) => Promise<void>;
    checkSettings: (scrim: ScrimInternal) => Promise<void>;
    collectSettings: (scrim: ScrimInternal) => Promise<void>;
    confirmSettings: (scrim: ScrimInternal) => Promise<void>;
    goToCollectPlayers: (scrim: ScrimInternal) => Promise<void>;
    checkPlayers: (scrim: ScrimInternal) => Promise<void>;
    collectPlayers: (scrim: ScrimInternal) => Promise<void>;
    collectPings: (scrim: ScrimInternal) => Promise<void>;
    confirmPings: (scrim: ScrimInternal) => Promise<void>;
    full: (scrim: ScrimInternal) => Promise<void>;
    empty: (scrim: ScrimInternal) => Promise<void>;
    goToCollectLobbyInfo: (scrim: ScrimInternal) => Promise<void>;
    checkLobbyInfo: (scrim: ScrimInternal) => Promise<void>;
    collectLobbyInfo: (scrim: ScrimInternal) => Promise<void>;
    checkReplays: (scrim: ScrimInternal) => Promise<void>;
    awaitBallchasing: (scrim: ScrimInternal) => Promise<void>;
    collectReplays: (scrim: ScrimInternal) => Promise<void>;
    pullReplayData: (scrim: ScrimInternal) => Promise<void>;
    confirmReplays: (scrim: ScrimInternal) => Promise<void>;
    done: (scrim: ScrimInternal) => Promise<void>;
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
        console.log("Initializing scrims...");

        const scrims = await this.scrimManagerService.getAllScrims();
        for (const scrim of scrims) {
            try {
                console.log(`Re-starting scrim by ${(await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId)).name}...`);
                await this.start(scrim, scrim.state);
            } catch (e) {
                console.error("An error has occured while attempting to start a scrim recovered from Redis", e);
            }
        }

        scrims.length
            ? console.log("Finished initializing scrims.")
            : console.log("No scrims found.");
    }

    start = async (scrim: ScrimInternal, state = ScrimState.GO_TO_COLLECT_SETTINGS): Promise<void> => {
        switch (state) {
            case ScrimState.COLLECT_SETTINGS:
                return await this.set(scrim, ScrimState.CHECK_SETTINGS);

            case ScrimState.COLLECT_PLAYERS:
            case ScrimState.COLLECT_PINGS:
            case ScrimState.FULL:
            case ScrimState.EMPTY:
                await this.scrimInternalService.setLastReactor(scrim, scrim.authorDiscordId);
                return await this.set(scrim, ScrimState.CHECK_PLAYERS);

            case ScrimState.COLLECT_LOBBY_INFO:
                return await this.set(scrim, ScrimState.CHECK_LOBBY_INFO);

            case ScrimState.COLLECT_REPLAYS:
            case ScrimState.AWAIT_BALLCHASING:
            case ScrimState.CONFIRM_REPLAYS:
            case ScrimState.PULL_REPLAY_DATA:
                return await this.set(scrim, ScrimState.CHECK_REPLAYS);

            case ScrimState.GO_TO_COLLECT_SETTINGS:
            case ScrimState.GO_TO_COLLECT_PLAYERS:
            case ScrimState.GO_TO_COLLECT_LOBBY_INFO:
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

        // Each state's expected possible resulting states are commented above it
        await this.scrimInternalService.setState(scrim, state);
        // switch (state) {
        //
        //     // CHECK_SETTINGS
        //     case ScrimState.GO_TO_COLLECT_SETTINGS: {
        //         await this.goToCollectSettings(scrim);
        //         break;
        //     }
        //
        //     // COLLECT_SETTINGS
        //     // CONFIRM_SETTINGS
        //     case ScrimState.CHECK_SETTINGS: {
        //         await this.checkSettings(scrim);
        //         break;
        //     }
        //
        //     // CHECK_SETTINGS
        //     case ScrimState.COLLECT_SETTINGS: {
        //         await this.collectSettings(scrim);
        //         break;
        //     }
        //
        //     // GO_TO_COLLECT_PLAYERS
        //     case ScrimState.CONFIRM_SETTINGS: {
        //         await this.confirmSettings(scrim);
        //         break;
        //     }
        //
        //     // CHECK_PLAYERS
        //     case ScrimState.GO_TO_COLLECT_PLAYERS:
        //         await this.goToCollectPlayers(scrim);
        //         break;
        //
        //     // COLLECT_PLAYERS
        //     // COLLECT_PINGS
        //     // CONFIRM_PINGS
        //     // FULL
        //     // EMPTY
        //     // CANCELLED
        //     case ScrimState.CHECK_PLAYERS:
        //         await this.checkPlayers(scrim);
        //         break;
        //
        //     // CHECK_PLAYERS
        //     case ScrimState.COLLECT_PLAYERS:
        //         await this.collectPlayers(scrim);
        //         break;
        //
        //     // CHECK_PLAYERS
        //     case ScrimState.COLLECT_PINGS:
        //         await this.collectPings(scrim);
        //         break;
        //
        //     // CHECK_PLAYERS
        //     case ScrimState.CONFIRM_PINGS:
        //         await this.confirmPings(scrim);
        //         break;
        //
        //     // GO_TO_COLLECT_LOBBY_INFO
        //     case ScrimState.FULL:
        //         await this.full(scrim);
        //         break;
        //
        //     // CANCEL
        //     case ScrimState.EMPTY:
        //         await this.empty(scrim);
        //         break;
        //
        //     // CHECK_LOBBY_INFO
        //     case ScrimState.GO_TO_COLLECT_LOBBY_INFO:
        //         await this.goToCollectLobbyInfo(scrim);
        //         break;
        //
        //     // COLLECT_LOBBY_INFO
        //     // CHECK_REPLAYS
        //     case ScrimState.CHECK_LOBBY_INFO:
        //         await this.checkLobbyInfo(scrim);
        //         break;
        //
        //     // CHECK_LOBBY_INFO
        //     case ScrimState.COLLECT_LOBBY_INFO:
        //         await this.collectLobbyInfo(scrim);
        //         break;
        //
        //     // COLLECT_REPLAYS
        //     // AWAIT_BALLCHASING
        //     // PULL_REPLAY_DATA
        //     // CONFIRM_REPLAYS
        //     // DONE
        //     case ScrimState.CHECK_REPLAYS:
        //         await this.checkReplays(scrim);
        //         break;
        //
        //     // CHECK_REPLAYS
        //     case ScrimState.COLLECT_REPLAYS:
        //         await this.collectReplays(scrim);
        //         break;
        //
        //     // CHECK_REPLAYS
        //     case ScrimState.AWAIT_BALLCHASING:
        //         await this.awaitBallchasing(scrim);
        //         break;
        //
        //     // CHECK_REPLAYS
        //     case ScrimState.PULL_REPLAY_DATA:
        //         await this.pullReplayData(scrim);
        //         break;
        //
        //     // CHECK_REPLAYS
        //     case ScrimState.CONFIRM_REPLAYS:
        //         try {
        //             await this.confirmReplays(scrim);
        //         } catch (e) {
        //             await this.dls.reportException(e, "CONFIRM_REPLAYS");
        //         }
        //         break;
        //
        //     // it dies here goodbye panCry
        //     case ScrimState.DONE:
        //     default:
        //         await this.done(scrim);
        //         break;
        // }
        await this.scrimQueuePromise;
        this.scrimQueue.queue.add(state, scrim);
    }

    /**
     * Send the setup message and save it to the scrim.
     * Add reactions without awaiting so that users will be able to add reactions at will.
     */
    goToCollectSettings = async (scrim: ScrimInternal): Promise<void> => {
        let setupMessage = await this.scrimInternalService.getSetupMessage(scrim);
        if (!setupMessage) {
            setupMessage = await (this.discordClient.users.cache.get(scrim.authorDiscordId))
                ?.send(await this.scrimSetupService.getSetupEmbed(scrim)) as Message;
            await this.scrimInternalService.setSetupMessage(scrim, setupMessage);
        }
        this.scrimSetupService.prepareSetupEmbed(scrim, setupMessage);

        await this.set(scrim, ScrimState.CHECK_SETTINGS);
    }

    /**
     * If the user has selected submit, go to confirmation.
     * Otherwise, loop back to collect another reaction.
     */
    checkSettings = async (scrim: ScrimInternal): Promise<void> => {
        if (scrim.collectConfirmationFrom.length) {
            await this.set(scrim, ScrimState.CONFIRM_SETTINGS);
            return;
        }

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
        if (scrim.isDirty) {
            await setupMessage.edit(await this.scrimSetupService.getSetupEmbed(scrim));
        }
        await this.scrimInternalService.clean(scrim);

        const collector = new MultiMessageCollectorHelper(setupMessage);
        collector.add(this.scrimCollectorService.collectScrimSettings(scrim), {
            collectorType: CollectorType.REACTION,
            timeout: 900000, // 15 minutes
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


            await this.set(
                scrim,
                ScrimState.CHECK_SETTINGS
            );
        });
        collector.start();
    }

    /**
     * If the user does anything except confirm here, the collector is killed and the scrim will die.
     * As such, .finally() sends us to player collection.
     */
    confirmSettings = async (scrim: ScrimInternal): Promise<void> => {
        const setupMessage = await this.scrimInternalService.getSetupMessage(scrim);
        if (!setupMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the setup message.");
            return;
        }
        await setupMessage.edit(await this.scrimSetupService.getConfirmationEmbed(scrim));

        // not awaiting this because the reactions don't have to hold anything up
        this.scrimSetupService.prepareConfirmationEmbed(setupMessage);

        const collector = new MultiMessageCollectorHelper(setupMessage);
        collector.add(this.scrimCollectorService.confirmScrimSettings(scrim), {
            collectorType: CollectorType.REACTION,
            timeout: 300000, // 5 minutes
            filter: (reaction: MessageReaction, user: User) => !user.bot && scrim.collectConfirmationFrom.includes(user.id)
        });
        collector.finally(async () => {
            if (scrim.hasConfirmed.length) {
                await this.scrimInternalService.clearCollectConfirmationFrom(scrim);
                await this.set(scrim, ScrimState.GO_TO_COLLECT_PLAYERS);
            } else {
                await this.scrimInternalService.setCancel(scrim, "Your confirmation has timed out, setup cancelled.");
                await this.set(scrim, ScrimState.CANCEL);
            }
        });
        collector.start();
    }

    /**
     * Send the scrim queuing embed, on which players may react to join the scrim.
     * Add reactions without awaiting so that users will be able to add reactions at will.
     * Save the scrim settings for next time this player queues.
     */
    goToCollectPlayers = async (scrim: ScrimInternal): Promise<void> => {
        await this.scrimInternalService.setCreatedTime(scrim);
        await this.scrimInternalService.clearCollectConfirmationFrom(scrim);
        scrim.hasConfirmed = [];
        if (scrim.isHosted) {
            await this.scrimInternalService.removePlayer(
                scrim,
                await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId)
            );
        }

        let queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!queueMessage) {
            queueMessage = await (await this.scrimChannelService.getScrimChannel())
                .send(await this.scrimQueuingService.getQueuingEmbed(scrim));
            await this.scrimInternalService.setQueueMessage(scrim, queueMessage);
        }
        this.scrimQueuingService.setupQueuingEmbed(scrim, queueMessage);

        (await this.scrimInternalService.getSetupMessage(scrim))
            ?.edit(await this.scrimSetupService.getCompleteEmbed(scrim));

        await this.scrimManagerService.saveScrimSettings(scrim);
        await this.set(scrim, ScrimState.CHECK_PLAYERS);
    }

    /**
     * Cycle through the collection of players until we are full or empty.
     * @param scrim
     */
    checkPlayers = async (scrim: ScrimInternal): Promise<void> => {
        // Get confirmation if we already have the pings,
        // otherwise get the pings.
        //
        // getCollectConfirmationFrom clears both of these fields when it's done.
        if (await this.scrimInternalService.getCollectPingsFrom(scrim)) {
            await this.scrimInternalService.getCollectConfirmationFrom(scrim)
                ? await this.set(scrim, ScrimState.CONFIRM_PINGS)
                : await this.set(scrim, ScrimState.COLLECT_PINGS);
            return;
        }

        if (await this.scrimInternalService.isFull(scrim)) {
            await this.scrimInternalService.clearCollectConfirmationFrom(scrim);
            await this.scrimInternalService.clearCollectPingsFrom(scrim);
            await this.set(scrim, ScrimState.FULL);

            return;
        }

        // We only care about the scrim being empty if there's no host
        if (await this.scrimInternalService.isEmpty(scrim) &&
            !scrim.isHosted) {
            await this.set(scrim, ScrimState.EMPTY);
            return;
        }

        // lastReactor gets set whenever someone joins or leaves,
        // and gets deleted every time we enter the COLLECT_PLAYERS state
        // If lastReactor is not set when we reach this, that means the
        // COLLECT_PLAYERS collector timed out, and we want to cancel
        if (scrim.lastReactor) {
            await this.set(scrim, ScrimState.COLLECT_PLAYERS);
            return;
        }

        await this.scrimInternalService.setCancel(scrim, "Your scrim has been cancelled due to timing out.");
        await this.set(scrim, ScrimState.CANCEL);
    }

    /**
     * Collect a single reaction, then use .finally() to set the scrim state back to check settings.
     * @param scrim
     */
    collectPlayers = async (scrim: ScrimInternal): Promise<void> => {
        const queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!queueMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the queue message.");
            return;
        }

        if (scrim.isDirty) {
            await queueMessage.edit(await this.scrimQueuingService.getQueuingEmbed(scrim));
            await this.scrimInternalService.clean(scrim);
        }

        await this.scrimInternalService.clearLastReactor(scrim);

        const collector = new MultiMessageCollectorHelper(queueMessage);
        collector.add(this.scrimCollectorService.collectPlayer(scrim), {
            collectorType: CollectorType.REACTION,
            timeout: 3600000, // 60 minutes
            filter: (reaction: MessageReaction, user: User) => !user.bot
        });
        collector.finally(async () => {
            await this.set(
                await this.scrimManagerService.getScrimBySnowflake(queueMessage.id),
                ScrimState.CHECK_PLAYERS
            );
        });
        collector.start();
        return;
    }

    /**
     * Ping the reactor asking for them to ping their teammates.
     * Collect a single reaction, then use .finally() to set the scrim state back to check settings.
     * @param scrim
     */
    collectPings = async (scrim: ScrimInternal): Promise<void> => {
        const queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!queueMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the queue message.");
            return;
        }

        const pingedUserId = (await this.scrimInternalService.getCollectPingsFrom(scrim))?.discordId;
        const pingsMessage = await queueMessage.channel
            .send({
                content: `<@${pingedUserId}>`,
                embed: await this.scrimQueuingService.getGenericEmbed(
                    scrim,
                    "Please send a single message, pinging every player you want to add to this scrim.",
                    false
                )
            });

        const collector = new MultiMessageCollectorHelper(pingsMessage);
        collector.add(this.scrimCollectorService.collectPings(scrim), {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: pingsMessage,
            filter: (m: Message) => m.author.id === pingedUserId,
            timeout: 30000 // 30 seconds
        });
        collector.finally(async () => {
            if (pingsMessage.deletable) {
                await pingsMessage.delete();
            }
            await this.set(
                scrim,
                ScrimState.CHECK_PLAYERS
            );
        });
        collector.start();
    }

    /**
     * Open a collector for confirmations from every player pinged to join a scrim.
     * Collect every reaction, and check after each one to see if we can run .finally()
     * This is a single collector for every reaction because we can't be certain we don't receive rapid collections.
     * @param scrim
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


        const collector = new MultiMessageCollectorHelper(pingsMessage);
        collector.add(this.scrimCollectorService.confirmPings(scrim), {
            collectorType: CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: 30000, // 30 seconds
            filter: (reaction: MessageReaction, user: User) => collectFrom.map(e => e.discordId).includes(user.id)
        });
        collector.finally(async () => {
            // If everyone confirmed, add the players to the queue.
            if (!scrim.collectConfirmationFrom.length) {
                const players = await Promise.all(
                    scrim.hasConfirmed.map(e => this.playerService.getPlayerByDiscordId(e))
                );
                await this.dls.debug(`\`\`\`${players.map(p => p.name).join("\n")}\`\`\``, "DEBUG: Adding players to scrim");

                const added = scrim.collectPingsAsTeam
                    ? await this.scrimInternalService.addPlayersAsTeamIfLegal(scrim, players)
                    : await this.scrimInternalService.addPlayers(scrim, players);

                // TODO: this code is also called in the CollectorService. 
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
            if (pingsMessage.deletable) {
                pingsMessage.delete();
            }
            if (confirmationMessage.deletable) {
                confirmationMessage.delete();
            }
            await this.scrimInternalService.clearPingsMessage(scrim);
            await this.scrimInternalService.clearCollectPingsFrom(scrim);
            await this.scrimInternalService.clearCollectConfirmationFrom(scrim);
            await this.set(scrim, ScrimState.CHECK_PLAYERS);
        });
        collector.start();
    }

    full = async (scrim: ScrimInternal): Promise<void> => {
        await this.scrimInternalService.generateTeams(scrim);
        await this.scrimInternalService.generateGameOrder(scrim);
        await this.set(scrim, ScrimState.GO_TO_COLLECT_LOBBY_INFO);
    }

    empty = async (scrim: ScrimInternal): Promise<void> => {
        await this.scrimInternalService.setCancel(scrim, "Your scrim has been cancelled due to being empty.");
        await this.set(scrim, ScrimState.CANCEL);
    }

    /**
     * Clean up after the CHECK_PLAYERS loop
     * @param scrim
     */
    goToCollectLobbyInfo = async (scrim: ScrimInternal): Promise<void> => {
        const queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (queueMessage?.deletable) {
            queueMessage.delete();
        }

        await this.set(scrim, ScrimState.CHECK_LOBBY_INFO);
    }

    /**
     * If the scrim has no host, generate lobby info.
     * Otherwise, prompt the host for lobby info and let the players know the lobby is being made.
     *
     * If the lobby info is set, send the DM out and go to collecting replays.
     * @param scrim
     */
    checkLobbyInfo = async (scrim: ScrimInternal): Promise<void> => {
        if (!scrim.isHosted) {
            await this.scrimInternalService.generateLobbyInfo(scrim);
        } else {
            // If this is the first loop, setup the lobby collection message 
            // and let the players know the lobby is being made.
            if (!(await this.scrimInternalService.getLobbyMessage(scrim))) {
                const lobbyMessage = await this.discordClient.users.cache.get(scrim.authorDiscordId)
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

        await this.set(scrim, ScrimState.CHECK_REPLAYS);
    }

    /**
     * Collect the name, pass, and confirmation with 1 collector.
     * If the player does anything except confirm here, the collector fails and the scrim is cancelled.
     * @param scrim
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
            filter: (m: Message) => m.author.id === scrim.authorDiscordId,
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
     * @param scrim
     */
    checkReplays = async (scrim: ScrimInternal): Promise<void> => {
        // We don't care about casual replays to go to the end.
        if (scrim.scrimType === ScrimType.CASUAL) {
            await this.set(scrim, ScrimState.DONE);
            return;
        }

        if (!scrim.replayUploadResponses.length && scrim.replayFilesCollected) {
            await this.scrimInternalService.setCancel(scrim, "Error uploading replays.");
            await this.scrimManagerService.saveScrim(scrim);
            await this.set(scrim, ScrimState.CANCEL);
            return;
        }
        // If there is no pending message, this is the first time we've looped through here, so send it.
        let pendingMessage = await this.scrimInternalService.getPendingMessage(scrim);
        if (!pendingMessage) {
            pendingMessage = await (await this.scrimChannelService.getReportChannel())
                .send(await this.scrimPendingService.getPendingEmbed(scrim));
            await this.scrimInternalService.setPendingMessage(scrim, pendingMessage);
        }

        // Get replays if we don't have them yet.
        if (!await this.scrimInternalService.hasCollectedAllReplays(scrim)) {
            await this.set(scrim, ScrimState.COLLECT_REPLAYS);
            return;
        }

        // We've collected all the replays so we're waiting on ballchasing to reply.
        // Wait 10 seconds before looping back here.
        if (!await this.scrimInternalService.hasUploadedAllReplays(scrim)) {
            await this.set(scrim, ScrimState.AWAIT_BALLCHASING);
            return;
        }
        // If any replays are errored, we need to ask for new replays and restart.
        // Send a message to ping everyone in the scrim asking for replays, and go back to COLLECT_REPLAYS
        let replayErrorMessage = await this.scrimInternalService.getReplayErrorMessage(scrim);
        const errors = (await this.scrimInternalService.getReplayUploadResponses(scrim)).filter(e => !(e.id && e.location)).length;
        if (errors) {
            const pendingMessage = await this.scrimInternalService.getPendingMessage(scrim);
            if (!pendingMessage) {
                await this.scrimInternalService.setCancel(scrim, "Could not locate the lobby info message.");
                return;
            }
            if (!replayErrorMessage) {
                replayErrorMessage = await (await this.scrimChannelService.getReportChannel())
                    .send(`${scrim.playerDiscordIds.map(e => `<@${e}>`).join(", ")}`, {
                        embed: await this.scrimQueuingService.getGenericEmbed(
                            scrim,
                            `${errors} uploaded replay files returned errors from Ballchasing. Please re-upload all replays from this scrim.`
                        )
                    });
                await this.scrimInternalService.setReplayErrorMessage(scrim, pendingMessage);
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
            await this.set(scrim, ScrimState.PULL_REPLAY_DATA);
            return;
        }

        // Ladies and gentlemen...
        // We got him.
        if (!scrim.collectConfirmationFrom.length &&
            !scrim.hasConfirmed.length) {
            await this.scrimInternalService.setCollectConfirmationFrom(
                scrim,
                [...await Promise.all(scrim.playerDiscordIds.map(e => this.playerService.getPlayerByDiscordId(e)))]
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
            await this.set(scrim, ScrimState.COLLECT_REPLAYS);
            return;
        }
    }

    /**
     * Wait 10 seconds before checking if replays have processed and pulled yet.
     *
     * TODO: Should players be allowed to re-queue once we get to this point?
     * How long it is until this step is complete depends on Ballchasing, not us.
     * @param scrim
     */
    awaitBallchasing = async (scrim: ScrimInternal): Promise<void> => {
        await new Promise(resolve => setTimeout(resolve, 10000));
        scrim = await this.scrimManagerService.getScrimBySnowflake(scrim.authorDiscordId);
        if (scrim && scrim.state === ScrimState.AWAIT_BALLCHASING) {
            await this.set(scrim, ScrimState.CHECK_REPLAYS);
        }
    }

    /**
     * This is a single collector for all messages because we can't be certain we don't receive rapid collections.
     * @param scrim
     */
    collectReplays = async (scrim: ScrimInternal): Promise<void> => {
        const pendingMessage = await this.scrimInternalService.getPendingMessage(scrim);
        if (!pendingMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the lobby info message.");
            await this.start(scrim, ScrimState.CANCEL);
            return;
        }

        const collector = new MultiMessageCollectorHelper(pendingMessage);
        collector.add(this.scrimCollectorService.collectReplays(scrim), {
            collectorType: CollectorType.MESSAGE,
            filter: (m: Message) => scrim.playerDiscordIds.includes(m.author.id),
            timeout: 7200000 // TODO: 2 hours, might need to be fine-tuned to how long each scrim is
        });
        collector.finally(async () => {
            await this.set(
                scrim,
                ScrimState.CHECK_REPLAYS
            );
        });
        collector.start();
    }

    /**
     * Try to download replays and save the data.
     * @param scrim
     */
    pullReplayData = async (scrim: ScrimInternal): Promise<void> => {
        try {
            const seriesReplays = await Promise.all(
                (await this.scrimInternalService.getReplayUploadResponses(scrim))
                    .map(e => this.ballchasingService.getReplayStats(e.id)
                        .then(this.ballchasingService.mapReplayStats)
                    )
            );
            await this.dls.debug(`Got the following SeriesReplay objects:\`\`\`${JSON.stringify(seriesReplays, null, 2)}\`\`\``, "DEBUG: pullReplayData");

            await this.scrimInternalService.setSeriesReplays(scrim, seriesReplays);
        } catch (e) {
            await this.dls.debug(`Encountered an error\n${e.message}\n\`\`\`${e.stack}\`\`\``, "DEBUG: pullReplayData");
        } finally {
            await this.set(scrim, ScrimState.CHECK_REPLAYS);
        }
    }

    /**
     * Perform internal verifications of replays, then ask for player verification.
     * Go back into the CHECK_REPLAYS loop once finished.
     *
     * TODO: Add internal verifications to ensure all the correct team matchups are there,
     * and that the time stamps at least *partially* make sense.
     * @param scrim
     */
    confirmReplays = async (scrim: ScrimInternal): Promise<void> => {
        let pendingMessage = await this.scrimInternalService.getPendingMessage(scrim);
        if (!pendingMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the scrim pending message.");
            return;
        }
        if (pendingMessage.deletable) {
            await pendingMessage.delete();
        }

        const reportChannel = await this.scrimChannelService.getReportChannel();
        pendingMessage = await reportChannel.send(await this.scrimPendingService.getReplayConfirmationEmbed(scrim));

        this.scrimPendingService.setupReplayConfirmationEmbed(pendingMessage);
        await this.scrimInternalService.setPendingMessage(scrim, pendingMessage);

        const collector = new MultiMessageCollectorHelper(pendingMessage);
        collector.add(this.scrimCollectorService.confirmReplays(scrim), {
            collectorType: CollectorType.REACTION,
            filter: (reaction: MessageReaction, user: User) => scrim.playerDiscordIds.includes(user.id),
            collectorTarget: pendingMessage,
            timeout: 3600000 // 1 hour
        });
        collector.finally(async () => {
            await this.set(
                scrim,
                ScrimState.CHECK_REPLAYS
            );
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
     * @param scrim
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
            messages.push(await this.scrimInternalService.getReplayErrorMessage(scrim));
        } catch (e) {
            await this.dls.reportException(e as Error, "Error encountered cleaning up scrim");
        }

        messages.forEach(m => {
            if (m?.deletable) {
                m.delete();
            }
        });

        await this.scrimManagerService.purgeScrim(scrim);
    }
}