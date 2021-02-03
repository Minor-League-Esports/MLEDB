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
        if (!scrim.state) {
            this.set(scrim, ScrimState.COLLECT_SETTINGS);
        }
        else throw new Error("You shouldn't have started that already-started scrim, kid.");
    }

    set = async (scrim: Scrim, status: ScrimState): Promise<void> => {
        if (scrim.cancel) {
            await this.scrimInternalService.setStatus(scrim, ScrimState.DONE);
            return;
        }

        await this.scrimInternalService.setStatus(scrim, status);
        switch (status) {

            // CONFIRM_SETTINGS
            // DONE
            case ScrimState.COLLECT_SETTINGS: {
                await this.collectSettings(scrim);
                break;
            }
                
            // SEND_TO_QUEUE
            // DONE
            case ScrimState.CONFIRM_SETTINGS: { 
                await this.confirmSettings(scrim);
                break;
            }

            // CHECK_FULL
            case ScrimState.SEND_TO_QUEUE:
                await this.sendToQueue(scrim);
                break;

            // COLLECTING_PLAYERS
            // COLLECTING_PINGS
            // FULL
            // EMPTY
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
            case ScrimState.FULL:
                await this.full(scrim);
                break;

            // DONE
            case ScrimState.EMPTY:
                await this.empty(scrim);
                break;

            // AWAITING_REPLAYS
            case ScrimState.COLLECT_LOBBY_INFO:
                await this.collectLobbyInfo(scrim);
                break;

            // DONE
            case ScrimState.COLLECT_REPLAYS:
                await this.collectReplays(scrim);
                break;

            case ScrimState.DONE:
            default:
                await this.done(scrim);
                break;
        }
    } 

    collectSettings = async (scrim: Scrim): Promise<void> => { 
        const setupMessage = await (this.discordClient.users.cache.get(scrim.authorDiscordId))
            ?.send(await this.scrimSetupService.getInitEmbed()) as Message;
        await this.scrimSetupService.setupInitEmbed(setupMessage);
        setupMessage.edit(await this.scrimSetupService.getSetupEmbed(scrim));

        await this.scrimInternalService.setSetupMessage(scrim, setupMessage);

        const collector = new MultiMessageCollectorHelper(setupMessage);
        collector.add(this.scrimCollectorService.collectScrimSettings, {
            collectorType: CollectorType.REACTION,
            timeout: 900000 // 15 minutes
        });
        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(setupMessage.id)),
                ScrimState.CONFIRM_SETTINGS
            );
        });
        collector.start();
    }

    confirmSettings = async (scrim: Scrim): Promise<void> => {
        const setupMessage = await this.scrimInternalService.getSetupMessage(scrim);
        if (!setupMessage) { return; }
        
        await this.scrimSetupService.setupConfirmationEmbed(setupMessage);
        (await this.scrimInternalService.getSetupMessage(scrim))
            ?.edit(await this.scrimSetupService.getConfirmationEmbed(scrim));

        const collector = new MultiMessageCollectorHelper(setupMessage);
        collector.add(this.scrimCollectorService.confirmScrimSettings, {
            collectorType: CollectorType.REACTION,
            timeout: 900000 // 15 minutes
        });
        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(setupMessage.id)),
                ScrimState.SEND_TO_QUEUE
            );
        });
        collector.start();
    }

    sendToQueue = async (scrim: Scrim): Promise<void> => {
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
        if (await this.scrimInternalService.isFull(scrim)) {
            await this.set(scrim, ScrimState.FULL);
            return;
        }

        if (await this.scrimInternalService.isEmpty(scrim)) {
            await this.set(scrim, ScrimState.EMPTY);
            return;
        }

        if (await this.scrimInternalService.getPingPlayers(scrim)) {
            await this.set(scrim, ScrimState.COLLECT_PINGS);
            return;
        }

        await this.set(scrim, ScrimState.COLLECT_PLAYERS);
    }

    collectPlayers = async (scrim: Scrim): Promise<void> => {
        const queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!queueMessage) {
            await this.set(scrim, ScrimState.DONE);
            return;
        }
        await queueMessage.edit(await this.scrimQueuingService.getQueuingEmbed(scrim));

        const collector = new MultiMessageCollectorHelper(queueMessage);
        collector.add(this.scrimCollectorService.collectPlayer, {
            collectorType: CollectorType.REACTION,
            timeout: 900000 // 15 minutes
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
            await this.set(scrim, ScrimState.DONE);
            return;
        }
        const pingedUser = (await this.scrimInternalService.getPingPlayers(scrim))?.discordId;

        const pingsMessage = await queueMessage.channel
            .send(`<@${pingedUser}>, if you are queuing with a team, please ping your teammates now. Otherwise, ping yourself.`);

        const collector = new MultiMessageCollectorHelper(pingsMessage);
        collector.add(this.scrimCollectorService.collectPings, {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: pingsMessage,
            filter: (m: Message) => m.author.id === pingedUser,
            timeout: 30000 // 30 seconds
        });
        collector.finally(async () => {
            if (pingsMessage.deletable) {pingsMessage.delete();}
            await this.scrimInternalService.clearPicksTeammates(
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
        await this.scrimInternalService.generateLobbyInfo(scrim);
        
        await this.set(scrim, ScrimState.COLLECT_REPLAYS);
    }

    empty = async (scrim: Scrim): Promise<void> => {
        await this.set(scrim, ScrimState.DONE);
    }

    collectLobbyInfo = async (scrim: Scrim): Promise<void> => {
        const lobbyMessage = await this.discordClient.users.cache.get(scrim.authorDiscordId)
            ?.send(await this.scrimPendingService.getLobbyCollectionEmbed(scrim)) as Message;
        await this.scrimInternalService.setLobbyMessage(scrim, lobbyMessage);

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
        await this.scrimInternalService.setStatus(scrim, ScrimState.COLLECT_REPLAYS);

        // send every player the lobby info DM
        // the embed getter parses who gets the "lobby creator" field
        for (const playerDiscordId of scrim.playerDiscordIds) {
            await this.discordClient.users.cache.get(playerDiscordId)
                ?.send(await this.scrimPendingService.getLobbyInfoEmbed(scrim, playerDiscordId));
        }

        const pendingMessage = await (await this.scrimChannelService.getReportChannel())
            .send(await this.scrimPendingService.getPendingEmbed(scrim));
        await this.scrimInternalService.setPendingMessage(scrim, pendingMessage);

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
        const queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (queueMessage && queueMessage.deletable) {queueMessage.delete();}
        const pendingMessage = await this.scrimInternalService.getPendingMessage(scrim);
        if (pendingMessage && pendingMessage.deletable) {pendingMessage.delete();}

        await this.scrimManagerService.purgeScrim(scrim);

        // TODO: Post some kind of results to a results channel
        // TODO: Save replays

        console.log(JSON.stringify(scrim, null, 2));
    }
}