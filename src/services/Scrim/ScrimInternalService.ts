import {Client, DMChannel, Message, Snowflake, TextChannel} from "discord.js";
import {inject, injectable} from "inversify";
import {Mode, modeToInt} from "../../models/db/Enums/Mode";
import {Player} from "../../models/db/Player/Player.type";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {ScrimSettings} from "../../models/internal/Scrim/ScrimSettings";
import {ScrimState} from "../../models/internal/Scrim/ScrimState";
import {ScrimType} from "../../models/internal/Scrim/ScrimType";
import {IPlayerService} from "../Player/PlayerService";
import {ISeasonService} from "../Season/SeasonService";
import {TYPES} from "../types";
import {IScrimManagerService} from "./ScrimManagerService";

/**
 * Any function that saves the scrim in redis will return a boolean indicating if the save was successful.
 * In a few cases, we use this to determine how we respond to the player.
 * For consistency, I made all functions that touch redis return a boolean, 
 * even though we don't necessarily use it every time.
 */
export interface IScrimInternalService { 
    setState(scrim: Scrim, state: ScrimState): Promise<boolean>;

    /**
     * Used to save settings from the last time a player queued.
     * Saves users a few clicks when they're trying to hurry along.
     * @param scrim 
     * @param settings 
     */
    applySettings(scrim: Scrim, settings: ScrimSettings): Promise<void>;

    /**
     * Used to check if message edits need to be made throughout the funnel.
     * @param scrim 
     */
    clean(scrim: Scrim): Promise<boolean>;

    /**
     * Set a cancel reason.
     * Any state change will check this field and force-quit the scrim if it exists.
     * @param scrim 
     * @param reason 
     */
    setCancel(scrim: Scrim, reason: string): Promise<boolean>;

    /**
     * Used to break out of the scrim setup loop.
     * @param scrim 
     */
    setConfirmSettings(scrim: Scrim): Promise<boolean>;

    /**
     * Used to break out of the player collection loop.
     * If this field isn't set at checkFull(), then the collector timed out.
     * Returns true if the scrim successfully saves.
     * @param scrim
     */
    setLastReactor(scrim: Scrim, snowflake: Snowflake): Promise<boolean>;

    /**
     * Called at the start of every collectPlayers() call.
     * @param scrim 
     */
    clearLastReactor(scrim: Scrim): Promise<boolean>;

    /**
     * Used to break out of the collect players loop.
     * If this is set at checkFull(), then we want to get pings from this player.
     * @param scrim 
     * @param player 
     */
    setCollectPingsFrom(scrim: Scrim, player: Player): Promise<boolean>;

    getCollectPingsFrom(scrim: Scrim): Promise<Player | undefined>;

    /**
     * Called at .finally() during a collectPings collector
     * @param scrim 
     */
    clearCollectPingsFrom(scrim: Scrim): Promise<boolean>;

    /**
     * Deletes the field after we no longer needed it.
     * @param scrim 
     */
    clearConfirmSettings(scrim: Scrim): Promise<boolean>;

    setCreatedTime(scrim: Scrim): Promise<boolean>;

    getCreatedTime(scrim: Scrim): Promise<string>;

    getAuthor(scrim: Scrim): Promise<Player>;

    /**
     * Returns every player in the scrim.
     * @param scrim 
     */
    getPlayers(scrim: Scrim): Promise<Array<Player>>;

    /**
     * Returns true if the player is queued in the provided scrim.
     * @param scrim 
     * @param player 
     */
    isQueued(scrim: Scrim, player: Player): Promise<boolean>;

    addPlayer(scrim: Scrim, player: Player): Promise<boolean>;

    addPlayers(scrim: Scrim, players: Array<Player>): Promise<boolean>;

    removePlayer(scrim: Scrim, player: Player): Promise<boolean>;

    removePlayers(scrim: Scrim, players: Array<Player>): Promise<boolean>;

    isTeamLegal(scrim: Scrim, players: Array<Player>): Promise<boolean>;

    /**
     * It's impossible for more than 2 teams to separately queue into 1 scrim, and this checks for that.
     * @param scrim 
     * @param players 
     */
    addPlayersAsTeamIfLegal(scrim: Scrim, players: Array<Player>): Promise<boolean>;

    getTeamByPlayer(scrim: Scrim, player: Player): Promise<Array<Player> | undefined>;

    /**
     * Use this instead of removePlayer() because this will ensure the team is also removed.
     * @param scrim 
     * @param player 
     */
    removeTeamAndPlayersByPlayer(scrim: Scrim, player: Player): Promise<boolean>;

    isFull(scrim: Scrim): Promise<boolean>;

    isEmpty(scrim: Scrim): Promise<boolean>;

    /**
     * Used to lazily randomize teams when the entire lobby is solo-queues.
     * @param scrim 
     */
    shufflePlayers(scrim: Scrim): Promise<void>;

    generateTeams(scrim: Scrim): Promise<boolean>;

    /**
     * Teams are kept as an array of up to two arrays. Blue = arr[0]
     * @param scrim 
     */
    getTeamBlue(scrim: Scrim): Promise<Array<Player>>;

    /**
     * Teams are kept as an array of up to two arrays. Orange = arr[1]
     * @param scrim
     */
    getTeamOrange(scrim: Scrim): Promise<Array<Player>>;

    /**
     * Checks scrim.mode and returns the number of games accordingly.
     * This ignores scrim.numGames unless scrim.mode dictates that the author can choose the number of games.
     * @param scrim 
     */
    getNumGames(scrim: Scrim): Promise<number>;

    setNumGames(scrim: Scrim, number: number): Promise<boolean>;

    setTypeIfLegal(scrim: Scrim, scrimType: ScrimType): Promise<boolean>;

    setMode(scrim: Scrim, mode: Mode): Promise<boolean>;

    getNumSpots(scrim: Scrim): Promise<number>;

    getSpotsRemaining(scrim: Scrim): Promise<number>;

    /**
     * Uses the ScrimManagerService to create random lobby information.
     * @param scrim 
     */
    generateLobbyInfo(scrim: Scrim): Promise<boolean>;
    
    setLobbyName(scrim: Scrim, name: string): Promise<boolean>;

    setLobbyPass(scrim: Scrim, pass: string): Promise<boolean>;

    /**
     * These are all the messages we use to find scrims with snowflakes.
     * In order to ensure we can re-build scrim collectors at will, we needed to save scrims 
     * by every player and also every collection message.
     */

    setSetupMessage(scrim: Scrim, message: Message): Promise<boolean>;

    getSetupMessage(scrim: Scrim): Promise<Message | undefined>;

    setQueueMessage(scrim: Scrim, message: Message): Promise<boolean>;

    getQueueMessage(scrim: Scrim): Promise<Message | undefined>;

    setLobbyMessage(scrim: Scrim, message: Message): Promise<boolean>;

    getLobbyMessage(scrim: Scrim): Promise<Message | undefined>;

    setPendingMessage(scrim: Scrim, message: Message): Promise<boolean>;

    getPendingMessage(scrim: Scrim): Promise<Message | undefined>;
}

@injectable()
export class ScrimInternalService implements IScrimInternalService {
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.SeasonService) seasonService: ISeasonService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    setState = async (scrim: Scrim, state: ScrimState): Promise<boolean> => { 
        if (scrim.state === state) {return false;}
        scrim.state = state;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    // TODO: Find a way to avoid calling all the saves that these functions usually call
    applySettings = async (scrim: Scrim, settings: ScrimSettings): Promise<void> => { 
        await Promise.all([
            this.setMode(scrim, settings.mode),
            this.setNumGames(scrim, settings.numGames),
            this.setTypeIfLegal(scrim, settings.scrimType)
        ]);
    }

    clean = async (scrim: Scrim): Promise<boolean> => { 
        scrim.isDirty = false;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setCancel = async (scrim: Scrim, reason: string): Promise<boolean> => {
        scrim.cancel = reason;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setConfirmSettings = async (scrim: Scrim): Promise<boolean> => {
        scrim.confirmSettings = true;
        return await this.scrimManagerService.saveScrim(scrim);
    }
    clearConfirmSettings = async (scrim: Scrim): Promise<boolean> => {
        delete scrim.confirmSettings;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setLastReactor = async (scrim: Scrim, snowflake: Snowflake): Promise<boolean> => {
        scrim.lastReactor = snowflake;
        return await this.scrimManagerService.saveScrim(scrim);
    }
    clearLastReactor = async (scrim: Scrim): Promise<boolean> => {
        delete scrim.lastReactor;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setCollectPingsFrom = async (scrim: Scrim, player: Player): Promise<boolean> => {
        scrim.collectPingsFrom = player.discordId;
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getCollectPingsFrom = async (scrim: Scrim): Promise<Player | undefined> => {
        if (scrim.collectPingsFrom) {
            try {
                return await this.playerService.getPlayerByDiscordId(scrim.collectPingsFrom);
            }
            catch {
                return;
            }
        }
    }
    clearCollectPingsFrom = async (scrim: Scrim): Promise<boolean> => {
        delete scrim.collectPingsFrom;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setCreatedTime = async (scrim: Scrim): Promise<boolean> => { 
        scrim.createdTime = new Date().toDateString();
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getCreatedTime = async (scrim: Scrim): Promise<string> => {
        return scrim.createdTime;
    }

    getAuthor = async (scrim: Scrim): Promise<Player> => { 
        return await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId);
    }

    isQueued = async (scrim: Scrim, player: Player): Promise<boolean> => {
        return scrim.playerDiscordIds.includes(player.discordId);
    }

    getPlayers = async (scrim: Scrim): Promise<Array<Player>> => { 
        return await Promise.all(
            scrim.playerDiscordIds.map(e => this.playerService.getPlayerByDiscordId(e))
        );
    }

    addPlayer = async (scrim: Scrim, player: Player): Promise<boolean> => {
        scrim.isDirty = true;
        scrim.playerDiscordIds.push(player.discordId);
        return await this.scrimManagerService.saveScrim(scrim);
    }

    addPlayers = async (scrim: Scrim, players: Array<Player>): Promise<boolean> => {
        scrim.isDirty = true;
        scrim.playerDiscordIds.push(...(players.map(p => p.discordId)));
        return await this.scrimManagerService.saveScrim(scrim);
    }

    removePlayer = async (scrim: Scrim, player: Player): Promise<boolean> => {
        scrim.isDirty = true;
        scrim.playerDiscordIds.splice(scrim.playerDiscordIds.indexOf(player.discordId), 1);
        await this.scrimManagerService.purgeScrimBySnowflake(player.discordId);
        return await this.scrimManagerService.saveScrim(scrim);
    }

    removePlayers = async (scrim: Scrim, players: Array<Player>): Promise<boolean> => {
        scrim.isDirty = true;
        const playerIds = players.map(p => p.discordId);
        scrim.playerDiscordIds = scrim.playerDiscordIds.filter(e => !playerIds.includes(e));
        await Promise.all(playerIds.map(async e => this.scrimManagerService.purgeScrimBySnowflake(e)));
        return await this.scrimManagerService.saveScrim(scrim);
    }

    isTeamLegal = async (scrim: Scrim, players: Array<Player>): Promise<boolean> => {
        if (scrim.teams.length > 2 ||
            players.length > modeToInt(scrim.mode)) {
            return false;
        }
        return true;
    }

    addPlayersAsTeamIfLegal = async (scrim: Scrim, players: Array<Player>): Promise<boolean> => { 
        if (!await this.isTeamLegal(scrim, players)) {return false;}

        scrim.teams.push(players.map(p => p.discordId));
        return await this.addPlayers(scrim, players);
    }

    getTeamByPlayer = async (scrim: Scrim, player: Player): Promise<Array<Player> | undefined> => {
        const teamDiscordIds = scrim.teams.find(e => e.includes(player.discordId));
        if (teamDiscordIds?.length) {
            return Promise.all([
                ...teamDiscordIds.map(async e => this.playerService.getPlayerByDiscordId(e))
            ]);
        }
    }

    removeTeamAndPlayersByPlayer = async (scrim: Scrim, player: Player): Promise<boolean> => { 
        const removedTeam = await this.getTeamByPlayer(scrim, player);
        if (removedTeam) {
            scrim.teams = scrim.teams.filter(e => !e.includes(player.discordId));
            return await this.removePlayers(scrim, removedTeam);
        }
        else { 
            return await this.removePlayer(scrim, player);
        }
    }

    isFull = async (scrim: Scrim): Promise<boolean> => {
        return (await this.getSpotsRemaining(scrim)) <= 0;
    }

    isEmpty = async (scrim: Scrim): Promise<boolean> => {
        return (await this.getNumSpots(scrim)) === (await this.getSpotsRemaining(scrim));
    }

    shufflePlayers = async (scrim: Scrim): Promise<void> => {
        const arr = scrim.playerDiscordIds.splice(0);
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        scrim.playerDiscordIds = arr;
    }

    generateTeams = async (scrim: Scrim): Promise<boolean> => {
        switch (scrim.scrimType) {
            // TODO: these types should all have their own generation methods
            case ScrimType.CASUAL:
            case ScrimType.COMPETITIVE:
            case ScrimType.ROUND_ROBIN: {
                await this.shufflePlayers(scrim);
                scrim.teams[0] = scrim.playerDiscordIds.slice(0, modeToInt(scrim.mode));
                scrim.teams[1] = scrim.playerDiscordIds.slice(modeToInt(scrim.mode));
                break;
            }
        }
        return await this.scrimManagerService.saveScrim(scrim);
    }

    getTeamBlue = async (scrim: Scrim): Promise<Array<Player>> => { 
        return Promise.all(
            scrim.teams[0].map(e => this.playerService.getPlayerByDiscordId(e))
        );
    }

    getTeamOrange = async (scrim: Scrim): Promise<Array<Player>> => {
        return Promise.all(
            scrim.teams[1].map(e => this.playerService.getPlayerByDiscordId(e))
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
        if (scrim.numGames === num) {return false;}
        scrim.isDirty = true;
        scrim.numGames = num;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setTypeIfLegal = async (scrim: Scrim, scrimType: ScrimType): Promise<boolean> => { 
        if (scrim.scrimType === scrimType) {return false;}
        if (scrimType === ScrimType.COMPETITIVE &&
            await this.seasonService.getCurrentSeason()) {
            return false;
        }

        scrim.isDirty = true;
        scrim.scrimType = scrimType;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setMode = async (scrim: Scrim, mode: Mode): Promise<boolean> => { 
        if (scrim.mode === mode) {return false;}
        scrim.isDirty = true;
        scrim.mode = mode;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    getNumSpots = async (scrim: Scrim): Promise<number> => {
        return modeToInt(scrim.mode) * 2;
    }

    getSpotsRemaining = async (scrim: Scrim): Promise<number> => {
        return await this.getNumSpots(scrim) - scrim.playerDiscordIds.length;
    }

    generateLobbyInfo = async (scrim: Scrim): Promise<boolean> => {
        scrim.lobbyName = "mle";
        scrim.lobbyPass = await this.scrimManagerService.getPassword();
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setLobbyName = async (scrim: Scrim, name: string): Promise<boolean> => {
        scrim.lobbyName = name;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setLobbyPass = async (scrim: Scrim, pass: string): Promise<boolean> => {
        scrim.lobbyPass = pass;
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