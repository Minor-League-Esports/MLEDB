import {Client, Message} from "discord.js";
import {inject, injectable} from "inversify";
import {MultiMessageCollectorHelper, CollectorType} from "../../bot/helpers/CollectorHelpers";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../models/internal/Scrim/ScrimState";
import {TYPES} from "../types";
import {IScrimChannelService} from "./ScrimChannelService";
import {IScrimCollectorService} from "./ScrimCollectorService";
import {IScrimManagerService} from "./ScrimManagerService";
import {IScrimPendingService} from "./ScrimPendingService";
import {IScrimQueuingService} from "./ScrimQueuingService";
import {IScrimInternalService} from "./ScrimInternalService";
import {IScrimSetupService} from "./ScrimSetupService";

export interface IScrimStateService { 
    start(scrim: Scrim): Promise<void>;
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
    @inject(TYPES.DiscordClient) discordClient: Client;

    start = async (scrim: Scrim): Promise<void> => {
        if (scrim.state) {throw new Error("Scrim has already been started.");}
        await this.set(scrim, ScrimState.GO_TO_COLLECT_SETTINGS);
    }

    set = async (scrim: Scrim, state: ScrimState): Promise<void> => {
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
        switch (state) {

            // CHECK_SETTINGS
            case ScrimState.GO_TO_COLLECT_SETTINGS: { 
                await this.goToCollectSettings(scrim);
                break;
            }

            // COLLECT_SETTINGS
            // CONFIRM_SETTINGS
            case ScrimState.CHECK_SETTINGS: { 
                await this.checkSettings(scrim);
                break;
            }

            // CHECK_SETTINGS
            case ScrimState.COLLECT_SETTINGS: {
                await this.collectSettings(scrim);
                break;
            }
                
            // SEND_TO_QUEUE
            case ScrimState.CONFIRM_SETTINGS: { 
                await this.confirmSettings(scrim);
                break;
            }

            // CHECK_FULL
            case ScrimState.GO_TO_COLLECT_PLAYERS:
                await this.goToCollectPlayers(scrim);
                break;

            // COLLECTING_PLAYERS
            // COLLECTING_PINGS
            // FULL
            // EMPTY
            // CANCELLED
            case ScrimState.CHECK_FULL:
                await this.checkFull(scrim);
                break;

            // CHECK_FULL
            case ScrimState.COLLECT_PLAYERS:
                await this.collectPlayers(scrim);
                break;

            // CHECK_FULL
            case ScrimState.COLLECT_PINGS:
                await this.collectPings(scrim);
                break;

            // COLLECTING_LOBBY_INFO
            // COLLECT_REPLAYS
            case ScrimState.FULL:
                await this.full(scrim);
                break;

            // CANCELLED
            case ScrimState.EMPTY:
                await this.empty(scrim);
                break;
            
            // COLLECT_LOBBY_INFO
            // COLLECT_REPLAYS
            case ScrimState.GO_TO_COLLECT_LOBBY_INFO:
                await this.goToCollectLobbyInfo(scrim);
                break;

            // COLLECT_REPLAYS
            case ScrimState.COLLECT_LOBBY_INFO:
                await this.collectLobbyInfo(scrim);
                break;

            // DONE
            case ScrimState.COLLECT_REPLAYS:
                await this.collectReplays(scrim);
                break;

            // end
            case ScrimState.DONE:
            default:
                await this.done(scrim);
                break;
        }
    } 

    goToCollectSettings = async (scrim: Scrim): Promise<void> => { 
        const setupMessage = await (this.discordClient.users.cache.get(scrim.authorDiscordId))
            ?.send(await this.scrimSetupService.getInitEmbed()) as Message;
        await this.scrimSetupService.setupInitEmbed(setupMessage);
        setupMessage.edit(await this.scrimSetupService.getSetupEmbed(scrim));

        await this.scrimInternalService.setSetupMessage(scrim, setupMessage);

        await this.set(scrim, ScrimState.CHECK_SETTINGS);
    }

    checkSettings = async (scrim: Scrim): Promise<void> => {
        if (scrim.confirmSettings) {
            await this.set(scrim, ScrimState.CONFIRM_SETTINGS);
            return;
        }

        await this.set(scrim, ScrimState.COLLECT_SETTINGS);
    }

    collectSettings = async (scrim: Scrim): Promise<void> => {
        const setupMessage = await this.scrimInternalService.getSetupMessage(scrim);
        if (!setupMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the setup message.");
            return;
        }
        await setupMessage.edit(await this.scrimSetupService.getSetupEmbed(scrim));

        const collector = new MultiMessageCollectorHelper(setupMessage);
        collector.add(this.scrimCollectorService.collectScrimSettings, {
            collectorType: CollectorType.REACTION,
            timeout: 900000 // 15 minutes
        });
        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(setupMessage.id)),
                ScrimState.CHECK_SETTINGS
            );
        });
        collector.start();
    }

    confirmSettings = async (scrim: Scrim): Promise<void> => {
        const setupMessage = await this.scrimInternalService.getSetupMessage(scrim);
        if (!setupMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the setup message.");
            return;
        }
        await this.scrimSetupService.setupConfirmationEmbed(setupMessage);
        await setupMessage.edit(await this.scrimSetupService.getConfirmationEmbed(scrim));

        const collector = new MultiMessageCollectorHelper(setupMessage);
        collector.add(this.scrimCollectorService.confirmScrimSettings, {
            collectorType: CollectorType.REACTION,
            timeout: 300000 // 5 minutes
        });
        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(setupMessage.id)),
                ScrimState.GO_TO_COLLECT_PLAYERS
            );
        });
        collector.start();
    }

    goToCollectPlayers = async (scrim: Scrim): Promise<void> => {
        await this.scrimInternalService.setCreatedTime(scrim);

        (await this.scrimInternalService.getSetupMessage(scrim))
            ?.edit(await this.scrimSetupService.getCompleteEmbed(scrim));

        const queueMessage = await (await this.scrimChannelService.getScrimChannel())
            .send(await this.scrimQueuingService.getInitEmbed());
        await this.scrimQueuingService.setupInitEmbed(scrim, queueMessage);
        await queueMessage.edit(await this.scrimQueuingService.getQueuingEmbed(scrim));

        await this.scrimInternalService.setQueueMessage(scrim, queueMessage);

        await this.set(scrim, ScrimState.CHECK_FULL);
    }

    checkFull = async (scrim: Scrim): Promise<void> => {
        if (await this.scrimInternalService.isEmpty(scrim)) {
            await this.set(scrim, ScrimState.EMPTY);
            return;
        }

        if (await this.scrimInternalService.isFull(scrim)) {
            await this.set(scrim, ScrimState.FULL);
            return;
        }

        if (await this.scrimInternalService.getCollectPingsFrom(scrim)) {
            await this.set(scrim, ScrimState.COLLECT_PINGS);
            return;
        }

        // lastReactor gets set whenever someone joins or leaves,
        // and gets deleted every time we enter the COLLECT_PLAYERS state
        // If lastReactor is not set when we reach this clause, that means
        // COLLECT_PLAYERS timed out after 1 hour, and we want to cancel
        if (scrim.lastReactor) { 
            await this.set(scrim, ScrimState.COLLECT_PLAYERS);
            return;
        }

        await this.scrimInternalService.setCancel(scrim, "Your scrim has been cancelled due to timing out.");
        await this.set(scrim, ScrimState.CANCEL);
    }

    collectPlayers = async (scrim: Scrim): Promise<void> => {
        const queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!queueMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the queue message.");
            return;
        }
        await queueMessage.edit(await this.scrimQueuingService.getQueuingEmbed(scrim));

        await this.scrimInternalService.clearLastReactor(scrim);

        const collector = new MultiMessageCollectorHelper(queueMessage);
        collector.add(this.scrimCollectorService.collectPlayer, {
            collectorType: CollectorType.REACTION,
            timeout: 3600000 // 60 minutes
        });
        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(queueMessage.id)),
                ScrimState.CHECK_FULL
            );
        });
        collector.start();
        return;
    }

    collectPings = async (scrim: Scrim): Promise<void> => {
        const queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!queueMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the queue message.");
            return;
        }
        const pingedUser = (await this.scrimInternalService.getCollectPingsFrom(scrim))?.discordId;

        const pingsMessage = await queueMessage.channel
            .send(`<@${pingedUser}>, please send a single message, pinging all of your teammates.`);

        const collector = new MultiMessageCollectorHelper(pingsMessage);
        collector.add(this.scrimCollectorService.collectPings, {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: pingsMessage,
            filter: (m: Message) => m.author.id === pingedUser,
            timeout: 30000 // 30 seconds
        });
        collector.finally(async () => {
            if (pingsMessage.deletable) {pingsMessage.delete();}
            await this.scrimInternalService.clearCollectPingsFrom(
                await this.scrimManagerService.getScrimBySnowflake(queueMessage.id)
            );
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(scrim.authorDiscordId)),
                ScrimState.CHECK_FULL
            );
        });
        collector.start();
    }

    full = async (scrim: Scrim): Promise<void> => {
        await this.scrimInternalService.generateTeams(scrim);        
        await this.set(scrim, ScrimState.GO_TO_COLLECT_LOBBY_INFO);
    }

    empty = async (scrim: Scrim): Promise<void> => {
        await this.scrimInternalService.setCancel(scrim, "Your scrim has been cancelled due to being empty.");
        await this.set(scrim, ScrimState.CANCEL);
    }

    goToCollectLobbyInfo = async (scrim: Scrim): Promise<void> => { 
        // Here we can do some logic to decide if someone should make their own lobby info
        // Until we have a use case for that, we just go to collecting replays

        // const lobbyMessage = await this.discordClient.users.cache.get(scrim.authorDiscordId)
        //     ?.send(await this.scrimPendingService.getLobbyCollectionEmbed(scrim)) as Message;
        // await this.scrimInternalService.setLobbyMessage(scrim, lobbyMessage);

        await this.scrimInternalService.generateLobbyInfo(scrim);

        // send every player the lobby info DM
        // the embed getter parses who gets the "lobby creator" field
        for (const playerDiscordId of scrim.playerDiscordIds) {
            await this.discordClient.users.cache.get(playerDiscordId)
                ?.send(await this.scrimPendingService.getLobbyInfoEmbed(scrim, playerDiscordId));
        }

        const pendingMessage = await (await this.scrimChannelService.getReportChannel())
            .send(await this.scrimPendingService.getPendingEmbed(scrim));
        await this.scrimInternalService.setPendingMessage(scrim, pendingMessage);

        await this.set(scrim, ScrimState.COLLECT_REPLAYS);
    }

    collectLobbyInfo = async (scrim: Scrim): Promise<void> => {
        const lobbyMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!lobbyMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the lobby info message.");
            return;
        }

        const collector = new MultiMessageCollectorHelper(lobbyMessage);
        collector.add(this.scrimCollectorService.collectLobbyInfo, {
            collectorType: CollectorType.MESSAGE,
            filter: (m: Message) => m.author.id === scrim.authorDiscordId,
            timeout: 30000 // 30 seconds
        });
        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(lobbyMessage.id)),
                ScrimState.COLLECT_REPLAYS
            );
        });
        collector.start();
    }

    collectReplays = async (scrim: Scrim): Promise<void> => {
        const pendingMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!pendingMessage) {
            await this.scrimInternalService.setCancel(scrim, "Could not locate the lobby info message.");
            return;
        }

        const collector = new MultiMessageCollectorHelper(pendingMessage);
        collector.add(this.scrimCollectorService.collectReplays, {
            collectorType: CollectorType.MESSAGE,
            filter: (m: Message) => scrim.playerDiscordIds.includes(m.author.id),
            timeout: 7200000 // TODO: this is 2 hours, might need to be fine-tuned to how long each scrim is
        });
        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(pendingMessage.id)),
                ScrimState.DONE
            );
        });
        collector.start();
    }

    done = async (scrim: Scrim): Promise<void> => {
        const messages = await Promise.all([
            this.scrimInternalService.getSetupMessage(scrim),
            this.scrimInternalService.getQueueMessage(scrim),
            this.scrimInternalService.getPendingMessage(scrim),
        ]);
        messages.forEach(m => {if (m?.deletable) {m.delete();}});

        await this.scrimManagerService.purgeScrim(scrim);

        // TODO: Post some kind of results to a results channel
        // TODO: Save replays

        console.log(JSON.stringify(scrim, null, 2));
    }
}