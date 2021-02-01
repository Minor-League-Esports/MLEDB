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

export interface IScrimInternalService { 
    setStatus(scrim: Scrim, status: ScrimStatus): Promise<boolean>;

    setCreatedTime(scrim: Scrim): Promise<boolean>;

    getAuthor(scrim: Scrim): Promise<Player>;

    getPlayers(scrim: Scrim): Promise<Array<Player>>;

    addPlayer(scrim: Scrim, player: Player): Promise<boolean>;

    addPlayers(scrim: Scrim, players: Array<Player>): Promise<boolean>;

    removePlayer(scrim: Scrim, player: Player): Promise<boolean>;

    shufflePlayers(scrim: Scrim): Promise<void>;

    setTeams(scrim: Scrim): Promise<boolean>;

    getTeamBlue(scrim: Scrim): Promise<Array<Player>>;

    getTeamOrange(scrim: Scrim): Promise<Array<Player>>;

    getNumGames(scrim: Scrim): Promise<number>;

    setNumGames(scrim: Scrim, number: number): Promise<boolean>;

    setType(scrim: Scrim, scrimType: ScrimType): Promise<boolean>;

    setMode(scrim: Scrim, mode: Mode): Promise<boolean>;

    getNumSpots(scrim: Scrim): Promise<number>;

    getSpotsRemaining(scrim: Scrim): Promise<number>;

    isFull(scrim: Scrim): Promise<boolean>;

    isEmpty(scrim: Scrim): Promise<boolean>;

    getPicksTeammates(scrim: Scrim): Promise<Player | undefined>;

    setPicksTeammates(scrim: Scrim, player: Player): Promise<boolean>;

    clearPicksTeammates(scrim: Scrim): Promise<boolean>;

    setSetupMessage(scrim: Scrim, message: Message): Promise<boolean>;

    getSetupMessage(scrim: Scrim): Promise<Message | undefined>;

    setQueueMessage(scrim: Scrim, message: Message): Promise<boolean>;

    getQueueMessage(scrim: Scrim): Promise<Message | undefined>;

    setTeammatesMessage(scrim: Scrim, message: Message): Promise<boolean>;

    getTeammatesMessage(scrim: Scrim): Promise<Message | undefined>;

    clearTeammatesMessage(scrim: Scrim): Promise<boolean>;

    setLobbyMessage(scrim: Scrim, message: Message): Promise<boolean>;

    getLobbyMessage(scrim: Scrim): Promise<Message | undefined>;

    setPendingMessage(scrim: Scrim, message: Message): Promise<boolean>;

    getPendingMessage(scrim: Scrim): Promise<Message | undefined>;
}

@injectable()
export class ScrimInternalService implements IScrimInternalService {
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    setStatus = async (scrim: Scrim, status: ScrimStatus): Promise<boolean> => { 
        scrim.status = status;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setCreatedTime = async (scrim: Scrim): Promise<boolean> => { 
        scrim.createdTime = new Date();
        return await this.scrimManagerService.saveScrim(scrim);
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
        const added = scrim.playerDiscordIds.length === scrim.playerDiscordIds.push(player.discordId);
        return added
            ? await this.scrimManagerService.saveScrim(scrim)
            : false;
    }

    addPlayers = async (scrim: Scrim, players: Array<Player>): Promise<boolean> => {
        const added = scrim.playerDiscordIds.length === scrim.playerDiscordIds.push(...(players.map(p => p.discordId)));
        return added
            ? await this.scrimManagerService.saveScrim(scrim)
            : false;
    }

    removePlayer = async (scrim: Scrim, player: Player): Promise<boolean> => {
        const removed = scrim.playerDiscordIds.splice(scrim.playerDiscordIds.indexOf(player.discordId), 1);
        return removed.length
            ? await this.scrimManagerService.saveScrim(scrim)
            : false;
    }

    shufflePlayers = async (scrim: Scrim): Promise<void> => {
        const arr = scrim.playerDiscordIds.splice(0);
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        scrim.playerDiscordIds = arr;
    }

    setTeams = async (scrim: Scrim): Promise<boolean> => {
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
        return await this.scrimManagerService.saveScrim(scrim);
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

    setNumGames = async (scrim: Scrim, num: number): Promise<boolean> => { 
        scrim.numGames = num;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setType = async (scrim: Scrim, scrimType: ScrimType): Promise<boolean> => { 
        scrim.scrimType = scrimType;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setMode = async (scrim: Scrim, mode: Mode): Promise<boolean> => { 
        scrim.mode = mode;
        return await this.scrimManagerService.saveScrim(scrim);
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

    getPicksTeammates = async (scrim: Scrim): Promise<Player | undefined> => { 
        if (scrim.picksTeammates) {
            try {
                return await this.playerService.getPlayerByDiscordId(scrim.picksTeammates);
            }
            catch {
                return;
            }
        }
    }
    setPicksTeammates = async (scrim: Scrim, player: Player): Promise<boolean> => { 
        scrim.picksTeammates = player.discordId;
        return await this.scrimManagerService.saveScrim(scrim);
    }
    clearPicksTeammates = async (scrim: Scrim): Promise<boolean> => { 
        delete scrim.picksTeammates;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setSetupMessage = async (scrim: Scrim, message: Message): Promise<boolean> => {
        scrim.setupMessageChannelId = message.channel.id;
        scrim.setupMessageId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getSetupMessage = async (scrim: Scrim): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.setupMessageChannelId) as DMChannel;
        return channel?.messages.fetch(scrim.setupMessageId);
    }

    setQueueMessage = async (scrim: Scrim, message: Message): Promise<boolean> => {
        scrim.queueMessageChannelId = message.channel.id;
        scrim.queueMessageId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getQueueMessage = async (scrim: Scrim): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.queueMessageChannelId) as TextChannel;
        return channel?.messages.fetch(scrim.queueMessageId);
    }

    setTeammatesMessage = async (scrim: Scrim, message: Message): Promise<boolean> => {
        scrim.teammatesMessageChannelId = message.channel.id;
        scrim.teammatesMessageId = message.id;
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getTeammatesMessage = async (scrim: Scrim): Promise<Message | undefined> => {
        if (!scrim.teammatesMessageId || !scrim.teammatesMessageChannelId) {return;}
        const channel = this.discordClient.channels.cache.get(scrim.teammatesMessageChannelId);
        if (!channel) {return;}
        return (channel as TextChannel).messages.fetch(scrim.teammatesMessageId);
    }
    clearTeammatesMessage = async (scrim: Scrim): Promise<boolean> => { 
        delete scrim.teammatesMessageId;
        delete scrim.teammatesMessageChannelId;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setLobbyMessage = async (scrim: Scrim, message: Message): Promise<boolean> => {
        scrim.lobbyMessageChannelId = message.channel.id;
        scrim.lobbyMessageId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getLobbyMessage = async (scrim: Scrim): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.lobbyMessageChannelId) as TextChannel;
        return channel?.messages.fetch(scrim.lobbyMessageId);
    }

    setPendingMessage = async (scrim: Scrim, message: Message): Promise<boolean> => {
        scrim.pendingMessageChannelId = message.channel.id;
        scrim.pendingMessageId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getPendingMessage = async (scrim: Scrim): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.pendingMessageChannelId) as TextChannel;
        return channel?.messages.fetch(scrim.pendingMessageId);
    }
}