import {Client, DMChannel, Message, TextChannel} from "discord.js";
import {inject, injectable} from "inversify";
import {Mode, modeToInt} from "../../models/db/Enums/Mode";
import {Player} from "../../models/db/Player/Player.type";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {ScrimStatus} from "../../models/internal/Scrim/ScrimStatus";
import {ScrimType} from "../../models/internal/Scrim/ScrimType";
import {IPlayerService} from "../Player/PlayerService";
import {TYPES} from "../types";
import {IScrimManagerService} from "./ScrimManagerService";

export interface IScrimService { 
    setStatus(scrim: Scrim, status: ScrimStatus): Promise<void>;

    getAuthor(scrim: Scrim): Promise<Player>;

    getPlayers(scrim: Scrim): Promise<Array<Player>>;

    addPlayer(scrim: Scrim, player: Player): Promise<boolean>;

    removePlayer(scrim: Scrim, player: Player): Promise<boolean>;

    shufflePlayers(scrim: Scrim): Promise<void>;

    setTeams(scrim: Scrim): Promise<void>;

    getTeamBlue(scrim: Scrim): Promise<Array<Player>>;

    getTeamOrange(scrim: Scrim): Promise<Array<Player>>;

    getNumGames(scrim: Scrim): Promise<number>;

    getNumSpots(scrim: Scrim): Promise<number>;

    getSpotsRemaining(scrim: Scrim): Promise<number>;

    isFull(scrim: Scrim): Promise<boolean>;

    isEmpty(scrim: Scrim): Promise<boolean>;

    setSetupMessage(scrim: Scrim, message: Message): Promise<void>;

    getSetupMessage(scrim: Scrim): Promise<Message | undefined>;

    setQueueMessage(scrim: Scrim, message: Message): Promise<void>;

    getQueueMessage(scrim: Scrim): Promise<Message | undefined>;

    setTeammatesMessage(scrim: Scrim, message: Message): Promise<void>;

    getTeammatesMessage(scrim: Scrim): Promise<Message | undefined>;

    setLobbyMessage(scrim: Scrim, message: Message): Promise<void>;

    getLobbyMessage(scrim: Scrim): Promise<Message | undefined>;

    setPendingMessage(scrim: Scrim, message: Message): Promise<void>;

    getPendingMessage(scrim: Scrim): Promise<Message | undefined>;
}

@injectable()
export class ScrimService implements IScrimService {
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    setStatus = async (scrim: Scrim, status: ScrimStatus): Promise<void> => { 
        scrim.status = status;
        switch (status) {
            case ScrimStatus.CREATED:
                scrim.createdTime = new Date();
                break;

            case ScrimStatus.FULL:
                await this.setTeams(scrim);
                break;

            case ScrimStatus.IN_PROGRESS:
                break;

            case ScrimStatus.DONE:
                break;
        }
    }

    getAuthor = async (scrim: Scrim): Promise<Player> => { 
        return await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId);
    }

    getPlayers = async (scrim: Scrim): Promise<Array<Player>> => { 
        return await Promise.all(
            scrim.playerDiscordIds.map(e => this.playerService.getPlayerByDiscordId(e))
        );
    }

    addPlayer = async (scrim: Scrim, player: Player): Promise<boolean> => {
        if (!(await this.scrimManagerService.isQueued(player.discordId)) &&
            !(await this.isFull(scrim))) {
            scrim.playerDiscordIds.push(player.discordId);
            return true;
        }
        return false;
    }

    removePlayer = async (scrim: Scrim, player: Player): Promise<boolean> => {
        if (await this.scrimManagerService.isQueued(player.discordId)) {
            scrim.playerDiscordIds.splice(scrim.playerDiscordIds.indexOf(player.discordId), 1);
            return true;
        }
        return false;
    }

    shufflePlayers = async (scrim: Scrim): Promise<void> => {
        const arr = scrim.playerDiscordIds.splice(0);
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        scrim.playerDiscordIds = arr;
    }

    setTeams = async (scrim: Scrim): Promise<void> => {
        switch (scrim.scrimType) {
            // TODO: these types should all have their own generation methods
            case ScrimType.CASUAL:
            case ScrimType.COMPETITIVE:
            case ScrimType.ROUND_ROBIN: {
                await this.shufflePlayers(scrim);
                scrim.teamBlue = scrim.playerDiscordIds.slice(0, modeToInt(scrim.mode));
                scrim.teamOrange = scrim.playerDiscordIds.slice(modeToInt(scrim.mode));
                break;
            }
        }
        return;
    }

    getTeamBlue = async (scrim: Scrim): Promise<Array<Player>> => { 
        return Promise.all(
            scrim.teamBlue.map(e => this.playerService.getPlayerByDiscordId(e))
        );
    }

    getTeamOrange = async (scrim: Scrim): Promise<Array<Player>> => {
        return Promise.all(
            scrim.teamOrange.map(e => this.playerService.getPlayerByDiscordId(e))
        );
    }

    getNumGames = async (scrim: Scrim): Promise<number> => {
        switch (scrim.scrimType) {
            case ScrimType.ROUND_ROBIN:
                switch (scrim.mode) {
                    case Mode.STANDARD:
                        return 4;

                    case Mode.SOLO:
                    case Mode.DOUBLES:
                    default:
                        return 3;
                }

            case ScrimType.CASUAL:
            case ScrimType.COMPETITIVE:
            default:
                return scrim.numGames;
        }
    }

    getNumSpots = async (scrim: Scrim): Promise<number> => {
        return modeToInt(scrim.mode) * 2;
    }

    getSpotsRemaining = async (scrim: Scrim): Promise<number> => {
        return await this.getNumSpots(scrim) - scrim.playerDiscordIds.length;
    }

    isFull = async (scrim: Scrim): Promise<boolean> => {
        return (await this.getSpotsRemaining(scrim)) <= 0;
    }

    isEmpty = async (scrim: Scrim): Promise<boolean> => {
        return (await this.getNumSpots(scrim)) === (await this.getSpotsRemaining(scrim));
    }

    setSetupMessage = async (scrim: Scrim, message: Message): Promise<void> => {
        scrim.setupMessageChannelId = message.channel.id;
        scrim.setupMessageId = message.id;
    }
    getSetupMessage = async (scrim: Scrim): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.setupMessageChannelId) as DMChannel;
        return channel?.messages.fetch(scrim.setupMessageId);
    }

    setQueueMessage = async (scrim: Scrim, message: Message): Promise<void> => {
        scrim.queueMessageChannelId = message.channel.id;
        scrim.queueMessageId = message.id;
    }
    getQueueMessage = async (scrim: Scrim): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.queueMessageChannelId) as TextChannel;
        return channel?.messages.fetch(scrim.queueMessageId);
    }

    setTeammatesMessage = async (scrim: Scrim, message: Message): Promise<void> => {
        scrim.teammatesMessageChannelId = message.channel.id;
        scrim.teammatesMessageId = message.id;
    }
    getTeammatesMessage = async (scrim: Scrim): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.teammatesMessageChannelId) as TextChannel;
        return channel?.messages.fetch(scrim.teammatesMessageId);
    }

    setLobbyMessage = async (scrim: Scrim, message: Message): Promise<void> => {
        scrim.lobbyMessageChannelId = message.channel.id;
        scrim.lobbyMessageId = message.id;
    }
    getLobbyMessage = async (scrim: Scrim): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.lobbyMessageChannelId) as TextChannel;
        return channel?.messages.fetch(scrim.lobbyMessageId);
    }

    setPendingMessage = async (scrim: Scrim, message: Message): Promise<void> => {
        scrim.pendingMessageChannelId = message.channel.id;
        scrim.pendingMessageId = message.id;
    }
    getPendingMessage = async (scrim: Scrim): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.pendingMessageChannelId) as TextChannel;
        return channel?.messages.fetch(scrim.pendingMessageId);
    }
}