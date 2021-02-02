import {Client, Message} from "discord.js";
import {inject, injectable} from "inversify";
import {MultiMessageCollectorHelper, CollectorType} from "../../bot/helpers/CollectorHelpers";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {ScrimStatus} from "../../models/internal/Scrim/ScrimStatus";
import {TYPES} from "../types";
import {IScrimChannelService} from "./ScrimChannelService";
import {IScrimCollectorService} from "./ScrimCollectorService";
import {IScrimManagerService} from "./ScrimManagerService";
import {IScrimPendingService} from "./ScrimPendingService";
import {IScrimQueuingService} from "./ScrimQueuingService";
import {IScrimInternalService} from "./ScrimInternalService";
import {IScrimSetupService} from "./ScrimSetupService";

export interface IScrimStateService { 
    set(scrim: Scrim, status: ScrimStatus): Promise<void>;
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

    set = async (scrim: Scrim, status: ScrimStatus): Promise<void> => {
        await this.scrimInternalService.setStatus(scrim, status);
        switch (status) {
            case ScrimStatus.INITIALIZING: {
                await this.initializing(scrim);
                break;
            }

            case ScrimStatus.CREATED:
                await this.created(scrim);
                break;

            case ScrimStatus.COLLECTING_PLAYERS:
                await this.collectingPlayers(scrim);
                break;

            case ScrimStatus.COLLECING_PINGS:
                await this.collectingPings(scrim);
                break;
            
            case ScrimStatus.CHECK_FULL:
                await this.checkFull(scrim);
                break;

            case ScrimStatus.FULL:
                await this.full(scrim);
                break;

            case ScrimStatus.EMPTY:
                await this.empty(scrim);
                break;

            case ScrimStatus.COLLECTING_LOBBY_INFO:
                await this.collectingLobbyInfo(scrim);
                break;

            case ScrimStatus.IN_PROGRESS:
                await this.inProgress(scrim);
                break;

            case ScrimStatus.DONE:
            default:
                await this.done(scrim);
                break;
        }
    } 

    initializing = async (scrim: Scrim): Promise<void> => { 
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
        collector.add(this.scrimCollectorService.confirmScrimSettings, {
            collectorType: CollectorType.REACTION,
            timeout: 900000 // 15 minutes
        });
        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(setupMessage.id)),
                ScrimStatus.CREATED
            );
        });
        collector.start();
    }

    created = async (scrim: Scrim): Promise<void> => {
        await this.scrimInternalService.setCreatedTime(scrim);

        (await this.scrimInternalService.getSetupMessage(scrim))
            ?.edit(await this.scrimSetupService.getCompleteEmbed(scrim));

        const queueMessage = await (await this.scrimChannelService.getScrimChannel())
            .send(await this.scrimQueuingService.getInitEmbed());
        await this.scrimQueuingService.setupInitEmbed(queueMessage);
        await queueMessage.edit(await this.scrimQueuingService.getQueuingEmbed(scrim));

        await this.scrimInternalService.setQueueMessage(scrim, queueMessage);

        await this.set(scrim, ScrimStatus.COLLECTING_PLAYERS);
    }

    collectingPlayers = async (scrim: Scrim): Promise<void> => {
        const queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!queueMessage) {
            await this.set(scrim, ScrimStatus.DONE);
            return;
        }

        const collector = new MultiMessageCollectorHelper(queueMessage);
        collector.add(this.scrimCollectorService.collectPlayer, {
            collectorType: CollectorType.REACTION,
            timeout: 900000 // 15 minutes
        });
        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(queueMessage.id)),
                ScrimStatus.CHECK_FULL
            );
        });
        collector.start();
        return;
    }

    collectingPings = async (scrim: Scrim): Promise<void> => {
        const queueMessage = await this.scrimInternalService.getQueueMessage(scrim);
        if (!queueMessage) {
            await this.set(scrim, ScrimStatus.DONE);
            return;
        }
        const pingedUser = (await this.scrimInternalService.getPicksTeammates(scrim))?.discordId;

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
                ScrimStatus.CHECK_FULL
            );
        });
        collector.start();
    }

    checkFull = async (scrim: Scrim): Promise<void> => { 
        if (await this.scrimInternalService.isFull(scrim)) {
            await this.set(scrim, ScrimStatus.FULL);
            return;
        }

        if (await this.scrimInternalService.isEmpty(scrim)) {
            await this.set(scrim, ScrimStatus.EMPTY);
            return;
        }

        if (await this.scrimInternalService.getPicksTeammates(scrim)) {
            await this.set(scrim, ScrimStatus.COLLECING_PINGS);
            return;
        }

        await this.set(scrim, ScrimStatus.COLLECTING_PLAYERS);
    }

    full = async (scrim: Scrim): Promise<void> => {
        await this.scrimInternalService.setTeams(scrim);
        for (const playerDiscordId of scrim.playerDiscordIds) {
            // TODO: uncomment this so that the scrim author doesn't receive this DM
            // if (player.discordId === this.scrim.author.discordId) {continue;}
            this.discordClient.users.cache.get(playerDiscordId)
                ?.send(await this.scrimPendingService.getLobbyPendingEmbed(scrim));
        }
        await this.set(scrim, ScrimStatus.COLLECTING_LOBBY_INFO);
    }

    empty = async (scrim: Scrim): Promise<void> => {
        await this.set(scrim, ScrimStatus.DONE);
    }

    collectingLobbyInfo = async (scrim: Scrim): Promise<void> => {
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
                ScrimStatus.IN_PROGRESS
            );
        });
        collector.start();
    }

    inProgress = async (scrim: Scrim): Promise<void> => {
        await this.scrimInternalService.setStatus(scrim, ScrimStatus.IN_PROGRESS);

        // send every player the lobby info DM
        for (const playerDiscordId of scrim.playerDiscordIds) {
            // TODO: uncomment this so that the scrim author doesn't receive this DM
            // if (player.discordId === this.scrim.author.discordId) {continue;}
            await this.discordClient.users.cache.get(playerDiscordId)
                ?.send(await this.scrimPendingService.getLobbyInfoEmbed(scrim));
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
                ScrimStatus.DONE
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