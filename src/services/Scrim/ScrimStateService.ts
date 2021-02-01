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
    @inject(TYPES.ScrimInteralService) scrimService: IScrimInternalService;
    @inject(TYPES.ScrimCollectorService) scrimCollectorService: IScrimCollectorService;
    @inject(TYPES.ScrimSetupService) scrimSetupService: IScrimSetupService;
    @inject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    @inject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;
    @inject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @inject(TYPES.DiscordClient) discordClient: Client;

    set = async (scrim: Scrim, status: ScrimStatus): Promise<void> => {
        await this.scrimService.setStatus(scrim, status);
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

            case ScrimStatus.COLLECTING_LOBBY_INFO:
                await this.collectingLobbyInfo(scrim);
                break;

            case ScrimStatus.IN_PROGRESS:
                await this.inProgress(scrim);
                break;

            case ScrimStatus.DONE:
                await this.done(scrim);
                break;

            case ScrimStatus.EMPTY:
                await this.empty(scrim);
                break;
        }
    } 

    initializing = async (scrim: Scrim): Promise<void> => { 
        const setupMessage = await (this.discordClient.users.cache.get(scrim.authorDiscordId))
            ?.send(await this.scrimSetupService.getInitEmbed()) as Message;
        await this.scrimSetupService.setupInitEmbed(setupMessage);
        setupMessage.edit(await this.scrimSetupService.getSetupEmbed(scrim));

        await this.scrimService.setSetupMessage(scrim, setupMessage);

        const collector = new MultiMessageCollectorHelper(setupMessage);
        collector.add(this.scrimCollectorService.collectScrimSettings, {
            collectorType: CollectorType.REACTION,
            collectorTarget: setupMessage,
            timeout: 900000 // 15 minutes
        });

        collector.add(this.scrimCollectorService.confirmScrimSettings, {
            collectorType: CollectorType.REACTION,
            collectorTarget: setupMessage,
            timeout: 900000 // 15 minutes
        });

        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(scrim.authorDiscordId)),
                ScrimStatus.CREATED
            );
        });

        collector.start();
    }

    created = async (scrim: Scrim): Promise<void> => {
        await this.scrimService.setCreatedTime(scrim);

        (await this.scrimService.getSetupMessage(scrim))
            ?.edit(await this.scrimSetupService.getCompleteEmbed(scrim));

        const queueMessage = await (await this.scrimChannelService.getScrimChannel())
            .send(await this.scrimQueuingService.getInitEmbed());
        await this.scrimQueuingService.setupInitEmbed(queueMessage);
        await queueMessage.edit(await this.scrimQueuingService.getQueuingEmbed(scrim));

        await this.scrimService.setQueueMessage(scrim, queueMessage);

        await this.set(scrim, ScrimStatus.COLLECTING_PLAYERS);
    }

    collectingPlayers = async (scrim: Scrim): Promise<void> => {
        const queueMessage = await this.scrimService.getQueueMessage(scrim) as Message;
        const collector = new MultiMessageCollectorHelper(queueMessage);
        collector.add(this.scrimCollectorService.collectPlayer, {
            collectorType: CollectorType.REACTION,
            collectorTarget: queueMessage,
            timeout: 900000 // 15 minutes
        });

        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(scrim.authorDiscordId)),
                ScrimStatus.CHECK_FULL
            );
        });

        collector.start();
        return;
    }

    collectingPings = async (scrim: Scrim): Promise<void> => {
        const queueMessage = await this.scrimService.getQueueMessage(scrim);
        if (!queueMessage) {return;}
        const teammatesMessage = await queueMessage.channel
            .send(`<@${(await this.scrimService.getPicksTeammates(scrim))?.discordId}>, if you are queuing with a team, please ping your teammates now. Otherwise, ping yourself.`);

        await this.scrimService.setTeammatesMessage(scrim, teammatesMessage);
        const collector = new MultiMessageCollectorHelper(queueMessage);
        collector.add(this.scrimCollectorService.collectPingsAsPlayers, {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: queueMessage,
            timeout: 30000 // 30 seconds
        });

        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(scrim.authorDiscordId)),
                ScrimStatus.CHECK_FULL
            );
        });

        collector.start();
    }

    checkFull = async (scrim: Scrim): Promise<void> => { 
        const teammatesMessage = await this.scrimService.getTeammatesMessage(scrim);
        if (teammatesMessage) { 
            if (teammatesMessage?.deletable) {
                await teammatesMessage.delete();
            }
            await this.scrimService.clearTeammatesMessage(scrim);
            await this.scrimService.clearPicksTeammates(scrim);
        }

        if (await this.scrimService.isFull(scrim)) {
            await this.set(scrim, ScrimStatus.FULL);
            return;
        }

        if (await this.scrimService.isEmpty(scrim)) {
            await this.set(scrim, ScrimStatus.EMPTY);
            return;
        }

        if (await this.scrimService.getPicksTeammates(scrim)) {
            await this.set(scrim, ScrimStatus.COLLECING_PINGS);
            return;
        }

        await this.set(scrim, ScrimStatus.COLLECTING_PLAYERS);
    }

    full = async (scrim: Scrim): Promise<void> => {
        await this.scrimService.setTeams(scrim);
        for (const playerDiscordId of scrim.playerDiscordIds) {
            // TODO: uncomment this so that the scrim author doesn't receive this DM
            // if (player.discordId === this.scrim.author.discordId) {continue;}
            this.discordClient.users.cache.get(playerDiscordId)
                ?.send(await this.scrimPendingService.getLobbyPendingEmbed(scrim));
        }
        await this.set(scrim, ScrimStatus.COLLECTING_LOBBY_INFO);
    }

    collectingLobbyInfo = async (scrim: Scrim): Promise<void> => {
        const lobbyMessage = await this.discordClient.users.cache.get(scrim.authorDiscordId)
            ?.send(await this.scrimPendingService.getLobbyCollectionEmbed(scrim)) as Message;

        await this.scrimService.setLobbyMessage(scrim, lobbyMessage);
        const collector = new MultiMessageCollectorHelper(lobbyMessage);
        collector.add(this.scrimCollectorService.collectLobbyInfo, {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: lobbyMessage,
            timeout: 30000 // 30 seconds
        });

        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(scrim.authorDiscordId)),
                ScrimStatus.IN_PROGRESS
            );
        });

        collector.start();
    }

    inProgress = async (scrim: Scrim): Promise<void> => {
        await this.scrimService.setStatus(scrim, ScrimStatus.IN_PROGRESS);

        // send every player the lobby info DM
        for (const playerDiscordId of scrim.playerDiscordIds) {
            // TODO: uncomment this so that the scrim author doesn't receive this DM
            // if (player.discordId === this.scrim.author.discordId) {continue;}
            await this.discordClient.users.cache.get(playerDiscordId)
                ?.send(await this.scrimPendingService.getLobbyInfoEmbed(scrim));
        }

        const pendingMessage = await (await this.scrimChannelService.getReportChannel())
            .send(await this.scrimPendingService.getPendingEmbed(scrim));
        await this.scrimService.setPendingMessage(scrim, pendingMessage);

        const collector = new MultiMessageCollectorHelper(pendingMessage);
        collector.add(this.scrimCollectorService.collectReplays, {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: pendingMessage,
            timeout: 7200000 // TODO: this is 2 hours, might need to be fine-tuned to how long each scrim is
        });

        collector.finally(async () => {
            await this.set(
                (await this.scrimManagerService.getScrimBySnowflake(scrim.authorDiscordId)),
                ScrimStatus.DONE
            );
        });

        collector.start();
    }

    done = async (scrim: Scrim): Promise<void> => {
        
        // TODO: Post some kind of results to a results channel
        // TODO: Save stats to some kind of history / leaderboard? 

        console.log(JSON.stringify(scrim, null, 2));

    }

    empty = async (scrim: Scrim): Promise<void> => {
        const queueMessage = await this.scrimService.getQueueMessage(scrim);
        if (queueMessage && queueMessage.deletable) {queueMessage.delete();}
        const pendingMessage = await this.scrimService.getPendingMessage(scrim);
        if (pendingMessage && pendingMessage.deletable) {pendingMessage.delete();}

        await this.scrimManagerService.purgeScrim(scrim);
    }
}