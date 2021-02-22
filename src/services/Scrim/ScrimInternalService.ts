import {Client, DMChannel, Message, MessageReaction, Snowflake, TextChannel, User} from "discord.js";
import {inject, injectable} from "inversify";
import {League} from "../../models/db/Enums/League";
import {Mode, modeToInt} from "../../models/db/Enums/Mode";
import {Player} from "../../models/db/Player/Player.type";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {CancelOpts, Collected, RawCollected, ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../models/internal/Scrim/ScrimState";
import {ScrimType} from "../../models/db/Enums/ScrimType";
import {BallchasingUploadResponse} from "../Ballchasing/BallchasingService";
import {IPlayerService} from "../Player/PlayerService";
import {ISeasonService} from "../Season/SeasonService";
import {ISeriesReplayService} from "../SeriesReplay/SeriesReplayService";
import {TYPES} from "../types";
import {IScrimManagerService} from "./ScrimManagerService";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";

/**
 * Any function that saves the scrim in redis will return a boolean indicating if the save was successful.
 * In a few cases, we use this to determine how we respond to the player.
 * For consistency, I made all functions that touch redis return a boolean,
 * even though we don't necessarily use it every time.
 */
export interface IScrimInternalService {
    setState(scrim: ScrimInternal, state: ScrimState): Promise<boolean>;

    /**
     * Used to check if message edits need to be made throughout the funnel.
     */
    clean(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Set a cancel reason.
     * Any state change will check this field and force-quit the scrim if it exists.
     */
    setCancel(scrim: ScrimInternal, reason: string | CancelOpts): Promise<boolean>;

    /**
     * Used to confirm a couple of steps in the scrim funnel.
     */
    setCollectConfirmationFrom(scrim: ScrimInternal, players: Array<Player>): Promise<boolean>;

    getCollectConfirmationFrom(scrim: ScrimInternal): Promise<Array<Player> | undefined>;

    /**
     * Removes a specific element of the array.
     */
    collectConfirmation(scrim: ScrimInternal, player: Player): Promise<boolean>;

    /**
     * Clears the array.
     */
    clearCollectConfirmationFrom(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Used to break out of the player collection loop.
     * If this field isn't set at checkFull(), then the collector timed out.
     * Returns true if the scrim successfully saves.
     */
    setLastReactor(scrim: ScrimInternal, snowflake: Snowflake): Promise<boolean>;

    /**
     * Called at the start of every collectPlayers() call.
     */
    clearLastReactor(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Used to break out of the collect players loop.
     * If this is set at checkFull(), then we want to get pings from this player.
     */
    setCollectPingsFrom(scrim: ScrimInternal, player: Player, asTeam?: boolean): Promise<boolean>;

    getCollectPingsFrom(scrim: ScrimInternal): Promise<Player | undefined>;

    /**
     * Called at .finally() during a collectPings collector
     */
    clearCollectPingsFrom(scrim: ScrimInternal): Promise<boolean>;

    setCreatedTime(scrim: ScrimInternal): Promise<boolean>;

    getCreatedTime(scrim: ScrimInternal): Promise<string>;

    getAuthor(scrim: ScrimInternal): Promise<Player>;

    /**
     * Returns every player in the scrim.
     */
    getPlayers(scrim: ScrimInternal): Promise<Array<Player>>;

    /**
     * Return true if casual, otherwise ensure all leagues match.
     */
    isLeagueAllowedToJoin(scrim: ScrimInternal, player: Player): Promise<boolean>;

    /**
     * Returns true if the player is queued in the provided scrim.
     */
    isQueued(scrim: ScrimInternal, player: Player): Promise<boolean>;

    addPlayer(scrim: ScrimInternal, player: Player): Promise<boolean>;

    addPlayers(scrim: ScrimInternal, players: Array<Player>): Promise<boolean>;

    removePlayer(scrim: ScrimInternal, player: Player): Promise<boolean>;

    removePlayers(scrim: ScrimInternal, players: Array<Player>): Promise<boolean>;

    /**
     * It's impossible for more than 2 teams to separately queue into 1 scrim, and this checks for that.
     */
    addPlayersAsTeamIfLegal(scrim: ScrimInternal, players: Array<Player>): Promise<boolean>;

    getTeamByPlayer(scrim: ScrimInternal, player: Player): Promise<Array<Player> | undefined>;

    /**
     * Use this instead of removePlayer() because this will ensure the team is also removed.
     */
    removeTeamAndPlayersByPlayer(scrim: ScrimInternal, player: Player): Promise<boolean>;

    isFull(scrim: ScrimInternal): Promise<boolean>;

    isEmpty(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Used to lazily randomize teams when the entire lobby is solo-queues.
     */
    shufflePlayers(scrim: ScrimInternal): Promise<void>;

    generateTeams(scrim: ScrimInternal): Promise<boolean>;

    generateGameOrder(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Teams are kept as an array of up to two arrays. Blue = arr[0]
     */
    getTeamBlue(scrim: ScrimInternal): Promise<Array<Player>>;

    /**
     * Teams are kept as an array of up to two arrays. Orange = arr[1]
     */
    getTeamOrange(scrim: ScrimInternal): Promise<Array<Player>>;

    /**
     * Prepends scrim.numGames with "Series of" or "Best of" according to scrim.scrimType.
     */
    getNumGamesString(scrim: ScrimInternal): Promise<string>;

    setNumGamesIfLegal(scrim: ScrimInternal, number: number): Promise<boolean>;

    /**
     * ScrimType can't be changed if the mode is set to SOLO.
     */
    setTypeAndGameNumIfLegal(scrim: ScrimInternal, scrimType: ScrimType): Promise<boolean>;

    /**
     * Mode can't be SOLO if the ScrimType is not casual.
     */
    setModeIfLegal(scrim: ScrimInternal, mode: Mode): Promise<boolean>;

    setIsHostedIfLegal(scrim: ScrimInternal, bool: boolean): Promise<boolean>;

    setHost(scrim: ScrimInternal, player: Player): Promise<boolean>;

    /**
     * We only need a new host if the current host is no longer on the player list, and the scrim is not hosted by the author.
     */
    setRandomHostIfNeeded(scrim: ScrimInternal): Promise<boolean>;

    setLeagueIfLegal(scrim: ScrimInternal, league: League): Promise<boolean>;

    getNumSpots(scrim: ScrimInternal): Promise<number>;

    getSpotsRemaining(scrim: ScrimInternal): Promise<number>;

    setSubmitter(scrim: ScrimInternal, player: Player): Promise<boolean>;

    getSubmitter(scrim: ScrimInternal): Promise<Player | undefined>;

    clearSubmitter(scrim: ScrimInternal): Promise<boolean>;

    pushReplayUploadResponses(scrim: ScrimInternal, responses: Array<BallchasingUploadResponse>): Promise<boolean>;

    getReplayUploadResponses(scrim: ScrimInternal): Promise<Array<BallchasingUploadResponse>>;

    hasUploadedAllReplays(scrim: ScrimInternal): Promise<boolean>;

    setSeriesReplays(scrim: ScrimInternal, replays: Array<SeriesReplay>): Promise<boolean>;

    getSeriesReplays(scrim: ScrimInternal): Promise<Array<SeriesReplay>>;

    hasCollectedAllReplays(scrim: ScrimInternal): Promise<boolean>;

    addReplaysCollected(scrim: ScrimInternal, count: number): Promise<boolean>;

    removeReplaysCollected(scrim: ScrimInternal, count: number): Promise<boolean>;

    resetReplays(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Uses the ScrimManagerService to create random lobby information.
     */
    generateLobbyInfo(scrim: ScrimInternal): Promise<boolean>;

    setLobbyName(scrim: ScrimInternal, name: string): Promise<boolean>;

    setLobbyPass(scrim: ScrimInternal, pass: string): Promise<boolean>;

    /**
     * Allow players to requeue after replays are collected.
     * This way players can continue to queue if we're waiting on Ballchasing.
     * TODO: Actually implement this.
     */
    isRequeueAllowed(scrim: ScrimInternal): Promise<boolean>;


    // These are all the messages we use to find scrims with snowflakes.
    // In order to ensure we can re-build scrim collectors at will, we needed to save scrims 
    // by every player and also every collection message.

    setSetupMessage(scrim: ScrimInternal, message: Message): Promise<boolean>;

    getSetupMessage(scrim: ScrimInternal): Promise<Message | undefined>;

    setQueueMessage(scrim: ScrimInternal, message: Message): Promise<boolean>;

    getQueueMessage(scrim: ScrimInternal): Promise<Message | undefined>;

    setPingsMessage(scrim: ScrimInternal, message: Message): Promise<boolean>;

    getPingsMessage(scrim: ScrimInternal): Promise<Message | undefined>;

    clearPingsMessage(scrim: ScrimInternal): Promise<boolean>;

    setPendingMessage(scrim: ScrimInternal, message: Message): Promise<boolean>;

    getPendingMessage(scrim: ScrimInternal): Promise<Message | undefined>;

    setReplayMessage(scrim: ScrimInternal, message: Message): Promise<boolean>;

    getReplayMessage(scrim: ScrimInternal): Promise<Message | undefined>;

    setReplayErrorMessage(scrim: ScrimInternal, message: Message): Promise<boolean>;

    getReplayErrorMessage(scrim: ScrimInternal): Promise<Message | undefined>;

    getCollected(scrim: ScrimInternal): Promise<Array<Collected>>;
    
    pushCollected(scrim: ScrimInternal, reaction?: MessageReaction, user?: User, message?: Message): Promise<boolean>;
    
    clearCollected(scrim: ScrimInternal): Promise<boolean>;
}

@injectable()
export class ScrimInternalService implements IScrimInternalService {
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.SeasonService) seasonService: ISeasonService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.SeriesReplayService) seriesReplayService: ISeriesReplayService;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;

    setState = async (scrim: ScrimInternal, state: ScrimState): Promise<boolean> => {
        scrim.lastState = scrim.state;
        scrim.state = state;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    clean = async (scrim: ScrimInternal): Promise<boolean> => {
        scrim.isDirty = false;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setCancel = async (scrim: ScrimInternal, reason: string): Promise<boolean> => {
        scrim.cancel = reason;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setCollectConfirmationFrom = async (scrim: ScrimInternal, players: Array<Player>): Promise<boolean> => {
        scrim.collectConfirmationFrom = players.map(e => e.discordId);
        scrim.hasConfirmed = [];
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getCollectConfirmationFrom = async (scrim: ScrimInternal): Promise<Array<Player> | undefined> => {
        if (scrim.collectConfirmationFrom.length) {
            try {
                return await Promise.all(
                    scrim.collectConfirmationFrom.map(e => this.playerService.getPlayerByDiscordId(e))
                );
            } catch (e) {
                await this.dls.reportException(e, "Failed to getCollectConfirmationFrom");
                return;
            }
        }
    }
    collectConfirmation = async (scrim: ScrimInternal, player: Player): Promise<boolean> => {
        if (!scrim.collectConfirmationFrom.includes(player.discordId)) {
            await this.dls.debug(`${player.discordId}`, "DEBUG: collectConfirmation | Could not find this discordId in the collectConfirmationFrom list");
            return false;
        }
        scrim.collectConfirmationFrom = scrim.collectConfirmationFrom.filter(e => e !== player.discordId);
        scrim.hasConfirmed.push(player.discordId);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    clearCollectConfirmationFrom = async (scrim: ScrimInternal): Promise<boolean> => {
        if (!scrim.collectConfirmationFrom.length) {
            return false;
        }
        scrim.collectConfirmationFrom = [];
        scrim.hasConfirmed = [];
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setLastReactor = async (scrim: ScrimInternal, snowflake: Snowflake): Promise<boolean> => {
        scrim.lastReactor = snowflake;
        return await this.scrimManagerService.saveScrim(scrim);
    }
    clearLastReactor = async (scrim: ScrimInternal): Promise<boolean> => {
        delete scrim.lastReactor;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setCollectPingsFrom = async (scrim: ScrimInternal, player: Player, asTeam = true): Promise<boolean> => {
        scrim.collectPingsFrom = player.discordId;
        scrim.collectPingsAsTeam = asTeam;
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getCollectPingsFrom = async (scrim: ScrimInternal): Promise<Player | undefined> => {
        if (scrim.collectPingsFrom) {
            try {
                return await this.playerService.getPlayerByDiscordId(scrim.collectPingsFrom);
            } catch (e) {
                await this.dls.reportException(e, "Failed to getCollectPingsFrom");
                return;
            }
        }
    }
    clearCollectPingsFrom = async (scrim: ScrimInternal): Promise<boolean> => {
        delete scrim.collectPingsFrom;
        delete scrim.collectPingsAsTeam;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setCreatedTime = async (scrim: ScrimInternal): Promise<boolean> => {
        scrim.createdTime = new Date().toDateString();
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getCreatedTime = async (scrim: ScrimInternal): Promise<string> => {
        return scrim.createdTime;
    }

    getAuthor = async (scrim: ScrimInternal): Promise<Player> => {
        return await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId);
    }

    isQueued = async (scrim: ScrimInternal, player: Player): Promise<boolean> => {
        return scrim.playerDiscordIds.includes(player.discordId);
    }

    getPlayers = async (scrim: ScrimInternal): Promise<Array<Player>> => {
        return await Promise.all(
            scrim.playerDiscordIds.map(e => this.playerService.getPlayerByDiscordId(e))
        );
    }

    isLeagueAllowedToJoin = async (scrim: ScrimInternal, player: Player): Promise<boolean> => { 
        if (scrim.scrimType === ScrimType.CASUAL) {return true;}
        else {return player.league === scrim.league;}
    }

    addPlayer = async (scrim: ScrimInternal, player: Player): Promise<boolean> => {
        scrim.isDirty = true;
        scrim.playerDiscordIds.push(player.discordId);
        return await this.scrimManagerService.saveScrim(scrim);
    }

    addPlayers = async (scrim: ScrimInternal, players: Array<Player>): Promise<boolean> => {
        scrim.isDirty = true;
        scrim.playerDiscordIds.push(...(players.map(p => p.discordId)));
        return await this.scrimManagerService.saveScrim(scrim);
    }

    removePlayer = async (scrim: ScrimInternal, player: Player): Promise<boolean> => {
        scrim.isDirty = true;
        scrim.playerDiscordIds.splice(scrim.playerDiscordIds.indexOf(player.discordId), 1);
        await this.scrimManagerService.purgeScrimBySnowflake(player.discordId);
        return await this.scrimManagerService.saveScrim(scrim);
    }

    removePlayers = async (scrim: ScrimInternal, players: Array<Player>): Promise<boolean> => {
        scrim.isDirty = true;
        const playerIds = players.map(p => p.discordId);
        scrim.playerDiscordIds = scrim.playerDiscordIds.filter(e => !playerIds.includes(e));
        await Promise.all(playerIds.map(async e => this.scrimManagerService.purgeScrimBySnowflake(e)));
        return await this.scrimManagerService.saveScrim(scrim);
    }

    addPlayersAsTeamIfLegal = async (scrim: ScrimInternal, players: Array<Player>): Promise<boolean> => {
        if (scrim.teams.length > 2 || // there's no way to legally fit 3 distinct teams into a single scrim
            players.length > modeToInt(scrim.mode) || // too many players on the team
            (players.length + scrim.playerDiscordIds.length) > (modeToInt(scrim.mode) * 2)) { // not enough spaces left
            return false;
        }

        scrim.teams.push(players.map(p => p.discordId));
        return await this.addPlayers(scrim, players); // this will save the scrim and return the bool we need
    }

    getTeamByPlayer = async (scrim: ScrimInternal, player: Player): Promise<Array<Player> | undefined> => {
        const teamDiscordIds = scrim.teams.find(e => e.includes(player.discordId));
        if (teamDiscordIds?.length) {
            return Promise.all([
                ...teamDiscordIds.map(async e => this.playerService.getPlayerByDiscordId(e))
            ]);
        }
    }

    removeTeamAndPlayersByPlayer = async (scrim: ScrimInternal, player: Player): Promise<boolean> => {
        const removedTeam = await this.getTeamByPlayer(scrim, player);
        if (removedTeam) {
            scrim.teams = scrim.teams.filter(e => !e.includes(player.discordId));
            return await this.removePlayers(scrim, removedTeam);
        } else {
            return await this.removePlayer(scrim, player);
        }
    }

    isFull = async (scrim: ScrimInternal): Promise<boolean> => {
        return (await this.getSpotsRemaining(scrim)) <= 0;
    }

    isEmpty = async (scrim: ScrimInternal): Promise<boolean> => {
        return (await this.getNumSpots(scrim)) === (await this.getSpotsRemaining(scrim));
    }

    shufflePlayers = async (scrim: ScrimInternal): Promise<void> => {
        const arr = scrim.playerDiscordIds.splice(0);
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        scrim.playerDiscordIds = arr;
    }

    generateTeams = async (scrim: ScrimInternal): Promise<boolean> => {
        switch (scrim.scrimType) {
            // Set any pre-arranged teams randomly as team1 and team2.
            // For each vacancy on each team, shuffle the player list and find the first player with no team.
            case ScrimType.CASUAL:
            case ScrimType.COMPETITIVE: {
                const team1 = (Math.round(Math.random()) ? scrim.teams.shift() : scrim.teams.pop()) ?? [];
                const team2 = scrim.teams.pop() ?? [];
                for (const team of [team1, team2]) {
                    while (team.length < modeToInt(scrim.mode)) {
                        await this.shufflePlayers(scrim);
                        const playerId =
                            scrim.playerDiscordIds.find(e => ![...team1, ...team2].includes(e));
                        team.push(playerId as Snowflake);
                    }
                }
                scrim.teams = [team1, team2];
                break;
            }
        }
        return await this.scrimManagerService.saveScrim(scrim);
    }

    generateGameOrder = async (scrim: ScrimInternal): Promise<boolean> => {
        // If we're doing a round robin scrim, we need a game order
        // They don't have to be played / uploaded in order, but they do have to play every provided combination
        await this.shufflePlayers(scrim);
        if (scrim.scrimType === ScrimType.ROUND_ROBIN) {
            switch (scrim.mode) {
                case Mode.DOUBLES: {
                    // There's probably a better way to write this, but at the end of the day this gets the job done.
                    scrim.gameOrder.push(
                        [[scrim.playerDiscordIds[0], scrim.playerDiscordIds[1]], [scrim.playerDiscordIds[2], scrim.playerDiscordIds[3]]]
                    );
                    scrim.gameOrder.push(
                        [[scrim.playerDiscordIds[0], scrim.playerDiscordIds[2]], [scrim.playerDiscordIds[1], scrim.playerDiscordIds[3]]]
                    );
                    scrim.gameOrder.push(
                        [[scrim.playerDiscordIds[0], scrim.playerDiscordIds[3]], [scrim.playerDiscordIds[2], scrim.playerDiscordIds[1]]]
                    );
                    break;
                }

                case Mode.STANDARD: {
                    // first game is easy
                    scrim.gameOrder.push([
                        [scrim.playerDiscordIds[0], scrim.playerDiscordIds[1], scrim.playerDiscordIds[2]],
                        [scrim.playerDiscordIds[3], scrim.playerDiscordIds[4], scrim.playerDiscordIds[5]]
                    ]);

                    // Next 3 games are randomly picked from 3 separate potential combinations
                    // Stats team requested it work like this to give us the best possible array of matchups
                    const indicies = [[0, 1], [0, 2], [1, 2]]; // teams are always these pairs with 1 random from the last 3 players in the list
                    while (indicies.length) {
                        const teamIndicies = indicies.shift() as Array<number>;
                        const team1 = [...teamIndicies.map(e => scrim.playerDiscordIds[e]), scrim.playerDiscordIds[Math.floor(Math.random() * 3) + 3]];
                        const team2 = scrim.playerDiscordIds.filter(e => !team1.includes(e));
                        scrim.gameOrder.push([team1, team2]);
                    }
                    break;
                }
            }
        }

        return await this.scrimManagerService.saveScrim(scrim);
    }

    getTeamBlue = async (scrim: ScrimInternal): Promise<Array<Player>> => {
        return Promise.all(
            scrim.teams[0].map(e => this.playerService.getPlayerByDiscordId(e))
        );
    }

    getTeamOrange = async (scrim: ScrimInternal): Promise<Array<Player>> => {
        return Promise.all(
            scrim.teams[1].map(e => this.playerService.getPlayerByDiscordId(e))
        );
    }

    getNumGamesString = async (scrim: ScrimInternal): Promise<string> => {
        return `${scrim.scrimType === ScrimType.ROUND_ROBIN ? "Series of" : "Best of"} ${scrim.numGames}`;
    }

    setNumGamesIfLegal = async (scrim: ScrimInternal, num: number): Promise<boolean> => {
        if (scrim.numGames === num) {
            return false;
        }
        switch (scrim.scrimType) { 
            case ScrimType.ROUND_ROBIN:
                if (scrim.mode === Mode.DOUBLES &&
                    num === 3) {
                    break;
                }
                if (scrim.mode === Mode.STANDARD &&
                    num === 4) {
                    break;
                }
                return false;
            
            case ScrimType.COMPETITIVE:
                if (![5, 7].includes(num)) {
                    return false;
                }
        }

        scrim.isDirty = true;
        scrim.numGames = num;
        return await this.scrimManagerService.saveScrim(scrim); 
    }

    setTypeAndGameNumIfLegal = async (scrim: ScrimInternal, scrimType: ScrimType): Promise<boolean> => {
        if (scrim.scrimType === scrimType) {
            return false;
        }
        if (scrimType === ScrimType.COMPETITIVE &&
            !(await this.seasonService.getCurrentSeason())) {
            return false;
        }
        if (scrim.mode === Mode.SOLO) {
            return false;
        }

        scrim.isDirty = true;
        scrim.scrimType = scrimType;

        // If this is competitive, ensure numGames is either 5 or 7
        if (scrim.scrimType === ScrimType.COMPETITIVE &&
            ![5, 7].includes(scrim.numGames)) {
            return await this.setNumGamesIfLegal(scrim, 5);
        }
        // If this is casual, we need an odd number of games
        else if (scrim.scrimType === ScrimType.CASUAL) {
            if (scrim.numGames % 2 !== 1) {
                return await this.setNumGamesIfLegal(scrim, 5);
            }
            else {
                return await this.scrimManagerService.saveScrim(scrim);
            }
        }
        // If this is round robin, ensure numGames is 3 or 4
        else if (scrim.scrimType === ScrimType.ROUND_ROBIN) {
            if (scrim.mode === Mode.DOUBLES) {
                return await this.setNumGamesIfLegal(scrim, 3);
            }
            else if (scrim.mode === Mode.STANDARD) {
                return await this.setNumGamesIfLegal(scrim, 4);
            }
            else { 
                return await this.scrimManagerService.saveScrim(scrim);
            }
        }
        // Otherwise leave it as is
        else { 
            return await this.scrimManagerService.saveScrim(scrim);
        }
    }

    setModeIfLegal = async (scrim: ScrimInternal, mode: Mode): Promise<boolean> => {
        if (scrim.mode === mode) {
            return false;
        }
        if (mode === Mode.SOLO &&
            scrim.scrimType !== ScrimType.CASUAL) {
            return false;
        }
        scrim.isDirty = true;
        scrim.mode = mode;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setIsHostedIfLegal = async (scrim: ScrimInternal, bool: boolean): Promise<boolean> => {
        if (scrim.isHostedByAuthor === bool ||
            !scrim.authorCanHost) {
            return false;
        }
        scrim.isDirty = true;
        scrim.isHostedByAuthor = bool;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setHost = async (scrim: ScrimInternal, player: Player): Promise<boolean> => {
        if (scrim.hostDiscordId === player.discordId) {
            return false;
        }
        scrim.isDirty = true;
        scrim.hostDiscordId = player.discordId;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setRandomHostIfNeeded = async (scrim: ScrimInternal): Promise<boolean> => {
        if (scrim.isHostedByAuthor ||
            scrim.playerDiscordIds.includes(scrim.hostDiscordId)) { 
            return false;
        }

        const randomPlayer = await this.playerService.getPlayerByDiscordId(
            scrim.playerDiscordIds[Math.floor(Math.random() * scrim.playerDiscordIds.length)]
        );
        return await this.setHost(scrim, randomPlayer);
    }

    setLeagueIfLegal = async (scrim: ScrimInternal, league: League): Promise<boolean> => {
        if (scrim.league !== league && !scrim.isHostedByAuthor) {
            return false;
        }
        scrim.isDirty = true;
        scrim.league = league;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    getNumSpots = async (scrim: ScrimInternal): Promise<number> => {
        return modeToInt(scrim.mode) * 2;
    }

    generateLobbyInfo = async (scrim: ScrimInternal): Promise<boolean> => {
        scrim.lobbyName = "mle";
        scrim.lobbyPass = await this.scrimManagerService.getUniquePassword();
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setLobbyName = async (scrim: ScrimInternal, name: string): Promise<boolean> => {
        scrim.lobbyName = name;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setLobbyPass = async (scrim: ScrimInternal, pass: string): Promise<boolean> => {
        scrim.lobbyPass = pass;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    getSpotsRemaining = async (scrim: ScrimInternal): Promise<number> => {
        return await this.getNumSpots(scrim) - scrim.playerDiscordIds.length;
    }

    setSubmitter = async (scrim: ScrimInternal, player: Player): Promise<boolean> => { 
        scrim.submitterDiscordId = player.discordId;
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getSubmitter = async (scrim: ScrimInternal): Promise<Player | undefined> => {
        if (!scrim.submitterDiscordId) {return;}
        return await this.playerService.getPlayerByDiscordId(scrim.submitterDiscordId);
    }
    clearSubmitter = async (scrim: ScrimInternal): Promise<boolean> => {
        delete scrim.submitterDiscordId;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    hasCollectedAllReplays = async (scrim: ScrimInternal): Promise<boolean> => {
        return scrim.replayFilesCollected === scrim.numGames;
    }
    addReplaysCollected = async (scrim: ScrimInternal, count: number): Promise<boolean> => {
        scrim.replayFilesCollected += count;
        return await this.scrimManagerService.saveScrim(scrim);
    }
    removeReplaysCollected = async (scrim: ScrimInternal, count: number): Promise<boolean> => {
        scrim.replayFilesCollected -= count;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    pushReplayUploadResponses = async (scrim: ScrimInternal, responses: Array<BallchasingUploadResponse>): Promise<boolean> => {
        scrim.replayUploadResponses.push(...responses.map(e => JSON.stringify(e)));
        await this.dls.debug(`New Replays
\`\`\`${JSON.stringify(responses, null, 2)}\`\`\`
All Replays
\`\`\`${JSON.stringify(scrim.replayUploadResponses, null, 2)}\`\`\``, "Adding replays to scrim!");
        return await this.scrimManagerService.saveScrim(scrim);
    }

    getReplayUploadResponses = async (scrim: ScrimInternal): Promise<Array<BallchasingUploadResponse>> => {
        return scrim.replayUploadResponses.map(e => JSON.parse(e)) as Array<BallchasingUploadResponse>;
    }
    hasUploadedAllReplays = async (scrim: ScrimInternal): Promise<boolean> => {
        await this.dls.debug(`Number of Games expected: ${scrim.numGames}
Number of Games Actual: ${scrim.numGames}
Number of Replay Upload Responses: ${scrim.replayUploadResponses.length}`,"DEBUG: hasUploadedAllReplays");
        return scrim.numGames === scrim.replayUploadResponses.length;
    }

    setSeriesReplays = async (scrim: ScrimInternal, replays: Array<SeriesReplay>): Promise<boolean> => {
        scrim.seriesReplays = replays;
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getSeriesReplays = async (scrim: ScrimInternal): Promise<Array<SeriesReplay>> => {
        try {
            return scrim.seriesReplays.sort((a, b) => a.played.getTime() - b.played.getTime());
        }
        catch { 
            return scrim.seriesReplays;
        }
    }

    resetReplays = async (scrim: ScrimInternal): Promise<boolean> => {
        await this.dls.log("DEBUG: Resetting scrim replays!", scrim.state);
        scrim.replayUploadResponses = [];
        scrim.seriesReplays = [];
        scrim.replayFilesCollected = 0;
        delete scrim.replayMessageId;
        delete scrim.replayMessageChannelId;
        delete scrim.submitterDiscordId;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    isRequeueAllowed = async (scrim: ScrimInternal): Promise<boolean> => {
        const legalStates = [
            ScrimState.CHECK_REPLAYS,
            ScrimState.PULL_REPLAYS,
            ScrimState.CONFIRM_REPLAYS,
            ScrimState.DONE,
            ScrimState.CANCEL
        ];
        return legalStates.includes(scrim.state);
    }

    setSetupMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.setupMessageChannelId = message.channel.id;
        scrim.setupMessageId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getSetupMessage = async (scrim: ScrimInternal): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.setupMessageChannelId) as DMChannel;
        try {
            return await channel?.messages.fetch(scrim.setupMessageId);
        } catch (e) {
            await this.dls.reportException(e, "Failed to getSetupMessage");
            return undefined;
        }
    }

    setQueueMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.queueMessageChannelId = message.channel.id;
        scrim.queueMessageId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getQueueMessage = async (scrim: ScrimInternal): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.queueMessageChannelId) as TextChannel;
        try {
            return await channel?.messages.fetch(scrim.queueMessageId);
        } catch (e) {
            await this.dls.reportException(e, "Failed to getQueueMessage");
            return undefined;
        }
    }

    setPingsMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.pingsMessageChannelId = message.channel.id;
        scrim.pingsMessageId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getPingsMessage = async (scrim: ScrimInternal): Promise<Message | undefined> => {
        if (!scrim.pingsMessageChannelId || !scrim.pingsMessageId) {
            return;
        }
        const channel = this.discordClient.channels.cache.get(scrim.pingsMessageChannelId) as TextChannel;
        try {
            return await channel?.messages.fetch(scrim.pingsMessageId);
        } catch (e) {
            await this.dls.reportException(e, "Failed to getPingsMessage");
            return undefined;
        }
    }
    clearPingsMessage = async (scrim: ScrimInternal): Promise<boolean> => {
        scrim.messageIds = scrim.messageIds.filter(e => e !== scrim.pingsMessageId);
        delete scrim.pingsMessageId;
        delete scrim.pingsMessageChannelId;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setPendingMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.pendingMessageChannelId = message.channel.id;
        scrim.pendingMessageId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getPendingMessage = async (scrim: ScrimInternal): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.pendingMessageChannelId) as TextChannel;
        try {
            return await channel?.messages.fetch(scrim.pendingMessageId);
        } catch (e) {
            await this.dls.reportException(e, "Failed to getPendingMessage");
            return undefined;
        }
    }

    setReplayMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.replayMessageId = message.channel.id;
        scrim.replayMessageChannelId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getReplayMessage = async (scrim: ScrimInternal): Promise<Message | undefined> => {
        if (!scrim.replayMessageChannelId || !scrim.replayMessageId) {
            return;
        }
        const channel = this.discordClient.channels.cache.get(scrim.replayMessageChannelId) as TextChannel;
        try {
            return await channel?.messages.fetch(scrim.replayMessageId);
        } catch (e) {
            await this.dls.reportException(e, "Failed to getReplayMessage");
            return undefined;
        }
    }

    setReplayErrorMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.replayErrorMessageId = message.channel.id;
        scrim.replayErrorMessageChannelId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getReplayErrorMessage = async (scrim: ScrimInternal): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.replayErrorMessageChannelId) as TextChannel;
        try {
            return await channel?.messages.fetch(scrim.replayErrorMessageId);
        } catch (e) {
            await this.dls.reportException(e, "Failed to getReplayErrorMessage");
            return undefined;
        }
    }

    getCollected = async (scrim: ScrimInternal): Promise<Array<Collected>> => {
        return Promise.all(scrim.collected.map(async collected => { 
            const col = {} as Collected;
            if (collected.collectedReactionEmoji) {
                col.emoji = collected.collectedReactionEmoji;
            }
            if (collected.collectedUserId) {
                const user = this.discordClient.users.cache.get(collected.collectedUserId);
                if (user) {
                    col.user = user;
                }
            }
            if (collected.collectedMessageChannelId && collected.collectedMessageId) {
                const channel = this.discordClient.channels.cache.get(collected.collectedMessageChannelId) as TextChannel;
                col.message = await channel.messages.fetch(collected.collectedMessageId);
            }
            return col;
        }));
    }
    pushCollected = async (scrim: ScrimInternal, reaction?: MessageReaction, user?: User, message?: Message): Promise<boolean> => { 
        const col = {} as RawCollected;
        if (reaction) {
            col.collectedReactionEmoji = reaction.emoji;
        }
        if (user) {
            col.collectedUserId = user.id;
        }
        if (message) {
            col.collectedMessageId = message.id;
            col.collectedMessageChannelId = message.channel.id;
        }

        scrim.collected.push(col);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    clearCollected = async (scrim: ScrimInternal): Promise<boolean> => {
        scrim.collected = [];
        return await this.scrimManagerService.saveScrim(scrim);
    }
}