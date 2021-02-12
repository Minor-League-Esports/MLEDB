import {Client, DMChannel, Message, Snowflake, TextChannel} from "discord.js";
import {inject, injectable} from "inversify";
import {League} from "../../models/db/Enums/League";
import {Mode, modeToInt} from "../../models/db/Enums/Mode";
import {Player} from "../../models/db/Player/Player.type";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../models/internal/Scrim/ScrimState";
import {ScrimType} from "../../models/internal/Scrim/ScrimType";
import {BallchasingUploadResponse} from "../Ballchasing/BallchasingService";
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
    setState(scrim: ScrimInternal, state: ScrimState): Promise<boolean>;

    /**
     * Used to check if message edits need to be made throughout the funnel.
     * @param scrim 
     */
    clean(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Set a cancel reason.
     * Any state change will check this field and force-quit the scrim if it exists.
     * @param scrim 
     * @param reason 
     */
    setCancel(scrim: ScrimInternal, reason: string): Promise<boolean>;

    /**
     * Used to confirm a couple of steps in the scrim funnel.
     * @param scrim 
     */
    setCollectConfirmationFrom(scrim: ScrimInternal, players: Array<Player>): Promise<boolean>;

    getCollectConfirmationFrom(scrim: ScrimInternal): Promise<Array<Player> | undefined>;

    /**
     * Removes a specific element of the array.
     * @param scrim 
     * @param player 
     */
    collectConfirmation(scrim: ScrimInternal, player: Player): Promise<boolean>;

    /**
     * Clears the array.
     * @param scrim 
     */
    clearCollectConfirmationFrom(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Used to break out of the player collection loop.
     * If this field isn't set at checkFull(), then the collector timed out.
     * Returns true if the scrim successfully saves.
     * @param scrim
     */
    setLastReactor(scrim: ScrimInternal, snowflake: Snowflake): Promise<boolean>;

    /**
     * Called at the start of every collectPlayers() call.
     * @param scrim 
     */
    clearLastReactor(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Used to break out of the collect players loop.
     * If this is set at checkFull(), then we want to get pings from this player.
     * @param scrim 
     * @param player 
     * @param asTeam
     */
    setCollectPingsFrom(scrim: ScrimInternal, player: Player, asTeam?: boolean): Promise<boolean>;

    getCollectPingsFrom(scrim: ScrimInternal): Promise<Player | undefined>;

    /**
     * Called at .finally() during a collectPings collector
     * @param scrim 
     */
    clearCollectPingsFrom(scrim: ScrimInternal): Promise<boolean>;

    setCreatedTime(scrim: ScrimInternal): Promise<boolean>;

    getCreatedTime(scrim: ScrimInternal): Promise<string>;

    getAuthor(scrim: ScrimInternal): Promise<Player>;

    /**
     * Returns every player in the scrim.
     * @param scrim 
     */
    getPlayers(scrim: ScrimInternal): Promise<Array<Player>>;

    /**
     * Returns true if the player is queued in the provided scrim.
     * @param scrim 
     * @param player 
     */
    isQueued(scrim: ScrimInternal, player: Player): Promise<boolean>;

    addPlayer(scrim: ScrimInternal, player: Player): Promise<boolean>;

    addPlayers(scrim: ScrimInternal, players: Array<Player>): Promise<boolean>;

    removePlayer(scrim: ScrimInternal, player: Player): Promise<boolean>;

    removePlayers(scrim: ScrimInternal, players: Array<Player>): Promise<boolean>;

    /**
     * It's impossible for more than 2 teams to separately queue into 1 scrim, and this checks for that.
     * @param scrim 
     * @param players 
     */
    addPlayersAsTeamIfLegal(scrim: ScrimInternal, players: Array<Player>): Promise<boolean>;

    getTeamByPlayer(scrim: ScrimInternal, player: Player): Promise<Array<Player> | undefined>;

    /**
     * Use this instead of removePlayer() because this will ensure the team is also removed.
     * @param scrim 
     * @param player 
     */
    removeTeamAndPlayersByPlayer(scrim: ScrimInternal, player: Player): Promise<boolean>;

    isFull(scrim: ScrimInternal): Promise<boolean>;

    isEmpty(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Used to lazily randomize teams when the entire lobby is solo-queues.
     * @param scrim 
     */
    shufflePlayers(scrim: ScrimInternal): Promise<void>;

    generateTeams(scrim: ScrimInternal): Promise<boolean>;

    generateGameOrder(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Teams are kept as an array of up to two arrays. Blue = arr[0]
     * @param scrim 
     */
    getTeamBlue(scrim: ScrimInternal): Promise<Array<Player>>;

    /**
     * Teams are kept as an array of up to two arrays. Orange = arr[1]
     * @param scrim
     */
    getTeamOrange(scrim: ScrimInternal): Promise<Array<Player>>;

    /**
     * Checks scrim.mode and returns the number of games accordingly.
     * This ignores scrim.numGames unless scrim.mode dictates that the author can choose the number of games.
     * @param scrim 
     */
    getNumGames(scrim: ScrimInternal): Promise<number>;

    setNumGames(scrim: ScrimInternal, number: number): Promise<boolean>;

    /**
     * ScrimType can't be changed if the mode is set to SOLO.
     * @param scrim 
     * @param scrimType 
     */
    setTypeIfLegal(scrim: ScrimInternal, scrimType: ScrimType): Promise<boolean>;

    /**
     * Mode can't be SOLO if the ScrimType is not casual.
     * @param scrim 
     * @param mode 
     */
    setModeIfLegal(scrim: ScrimInternal, mode: Mode): Promise<boolean>;

    setIsHostedIfLegal(scrim: ScrimInternal, bool: boolean): Promise<boolean>;

    setLeagueIfLegal(scrim: ScrimInternal, league: League): Promise<boolean>;

    getNumSpots(scrim: ScrimInternal): Promise<number>;

    getSpotsRemaining(scrim: ScrimInternal): Promise<number>;

    hasRequestedAllReplays(scrim: ScrimInternal): Promise<boolean>;

    addReplaysRequested(scrim: ScrimInternal, count: number): Promise<boolean>;

    hasProcessedAllReplays(scrim: ScrimInternal): Promise<boolean>;

    pushBallchasingResponses(scrim: ScrimInternal, responses: Array<BallchasingUploadResponse>): Promise<boolean>;

    getBallchasingResponses(scrim: ScrimInternal): Promise<Array<BallchasingUploadResponse>>;

    hasReceivedAllReplayDatas(scrim: ScrimInternal): Promise<boolean>;

    // TODO: These aren't unknown, they're something specific that is currently unknown
    pushReplayDatas(scrim: ScrimInternal, responses: Array<unknown>): Promise<boolean>;

    // TODO: These aren't unknown, they're something specific that is currently unknown
    getReplayDatas(scrim: ScrimInternal): Promise<Array<unknown>>;

    hasCollectedAllReplays(scrim: ScrimInternal): Promise<boolean>;

    addReplaysCollected(scrim: ScrimInternal, count: number): Promise<boolean>;

    removeReplaysCollected(scrim: ScrimInternal, count: number): Promise<boolean>;

    resetReplays(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Uses the ScrimManagerService to create random lobby information.
     * @param scrim 
     */
    generateLobbyInfo(scrim: ScrimInternal): Promise<boolean>;
    
    setLobbyName(scrim: ScrimInternal, name: string): Promise<boolean>;

    setLobbyPass(scrim: ScrimInternal, pass: string): Promise<boolean>;

    /**
     * Allow players to requeue after replays are collected.
     * This way players can continue to queue if we're waiting on Ballchasing.
     * @param scrim 
     */
    isRequeueAllowed(scrim: ScrimInternal): Promise<boolean>;

    /**
     * These are all the messages we use to find scrims with snowflakes.
     * In order to ensure we can re-build scrim collectors at will, we needed to save scrims 
     * by every player and also every collection message.
     */

    setSetupMessage(scrim: ScrimInternal, message: Message): Promise<boolean>;

    getSetupMessage(scrim: ScrimInternal): Promise<Message | undefined>;

    setQueueMessage(scrim: ScrimInternal, message: Message): Promise<boolean>;

    getQueueMessage(scrim: ScrimInternal): Promise<Message | undefined>;

    setPingsMessage(scrim: ScrimInternal, message: Message): Promise<boolean>;

    getPingsMessage(scrim: ScrimInternal): Promise<Message | undefined>;

    clearPingsMessage(scrim: ScrimInternal): Promise<boolean>;

    setLobbyMessage(scrim: ScrimInternal, message: Message): Promise<boolean>;

    getLobbyMessage(scrim: ScrimInternal): Promise<Message | undefined>;

    setPendingMessage(scrim: ScrimInternal, message: Message): Promise<boolean>;

    getPendingMessage(scrim: ScrimInternal): Promise<Message | undefined>;

    setReplayErrorMessage(scrim: ScrimInternal, message: Message): Promise<boolean>;

    getReplayErrorMessage(scrim: ScrimInternal): Promise<Message | undefined>;
}

@injectable()
export class ScrimInternalService implements IScrimInternalService {
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.SeasonService) seasonService: ISeasonService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    setState = async (scrim: ScrimInternal, state: ScrimState): Promise<boolean> => { 
        if (scrim.state === state) {return false;}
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
            }
            catch {
                return;
            }
        }
    }
    collectConfirmation = async (scrim: ScrimInternal, player: Player): Promise<boolean> => { 
        if (!scrim.collectConfirmationFrom.includes(player.discordId)) {return false;}
        scrim.collectConfirmationFrom = scrim.collectConfirmationFrom.filter(e => e !== player.discordId);
        scrim.hasConfirmed.push(player.discordId);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    clearCollectConfirmationFrom = async (scrim: ScrimInternal): Promise<boolean> => {
        if (!scrim.collectConfirmationFrom.length) {return false;}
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
            }
            catch {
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
        }
        else { 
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
                    const indicies = [[0, 1], [0, 2], [2, 3]]; // teams are always these pairs with 1 random from the last 3 players in the list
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

    getNumGames = async (scrim: ScrimInternal): Promise<number> => {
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

    setNumGames = async (scrim: ScrimInternal, num: number): Promise<boolean> => { 
        if (scrim.numGames === num) {return false;}
        scrim.isDirty = true;
        scrim.numGames = num;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setTypeIfLegal = async (scrim: ScrimInternal, scrimType: ScrimType): Promise<boolean> => { 
        if (scrim.scrimType === scrimType) {return false;}
        if (scrimType === ScrimType.COMPETITIVE &&
            !(await this.seasonService.getCurrentSeason())) {
            return false;
        }
        if (scrim.mode === Mode.SOLO) {return false;}

        scrim.isDirty = true;
        scrim.scrimType = scrimType;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setModeIfLegal = async (scrim: ScrimInternal, mode: Mode): Promise<boolean> => { 
        if (scrim.mode === mode) {return false;}
        if (mode === Mode.SOLO &&
            scrim.scrimType !== ScrimType.CASUAL) {return false;}
        scrim.isDirty = true;
        scrim.mode = mode;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setIsHostedIfLegal = async (scrim: ScrimInternal, bool: boolean): Promise<boolean> => { 
        if (scrim.isHosted === bool ||
            !scrim.authorCanHost) {return false;}
        scrim.isDirty = true;
        scrim.isHosted = bool;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setLeagueIfLegal = async (scrim: ScrimInternal, league: League): Promise<boolean> => { 
        if (scrim.league !== league && !scrim.isHosted) {return false;}
        scrim.isDirty = true;
        scrim.league = league;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    getNumSpots = async (scrim: ScrimInternal): Promise<number> => {
        return modeToInt(scrim.mode) * 2;
    }

    getSpotsRemaining = async (scrim: ScrimInternal): Promise<number> => {
        return await this.getNumSpots(scrim) - scrim.playerDiscordIds.length;
    }

    hasReceivedAllReplayDatas = async (scrim: ScrimInternal): Promise<boolean> => {
        return scrim.replayFilesCollected === scrim.replayDatas.length;
    }
    hasRequestedAllReplays = async (scrim: ScrimInternal): Promise<boolean> => { 
        return scrim.replaysRequested === scrim.ballchasingResponses.length;
    }
    addReplaysRequested = async (scrim: ScrimInternal, count: number): Promise<boolean> => {
        scrim.replaysRequested += count;
        return await this.scrimManagerService.saveScrim(scrim);
    }
    pushReplayDatas = async (scrim: ScrimInternal, datas: Array<unknown>): Promise<boolean> => {
        scrim.replayDatas.push(...(datas.map(e => JSON.stringify(e))));
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getReplayDatas = async (scrim: ScrimInternal): Promise<Array<BallchasingUploadResponse>> => {
        return scrim.replayDatas.map(e => JSON.parse(e)) as Array<BallchasingUploadResponse>;
    }

    hasProcessedAllReplays = async (scrim: ScrimInternal): Promise<boolean> => {
        return scrim.replayFilesCollected === scrim.ballchasingResponses.length;
    }
    pushBallchasingResponses = async (scrim: ScrimInternal, responses: Array<BallchasingUploadResponse>): Promise<boolean> => {
        scrim.ballchasingResponses.push(...(responses.map(e => JSON.stringify(e))));
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getBallchasingResponses = async (scrim: ScrimInternal): Promise<Array<BallchasingUploadResponse>> => {
        return scrim.ballchasingResponses.map(e => JSON.parse(e)) as Array<BallchasingUploadResponse>;
    }

    hasCollectedAllReplays = async (scrim: ScrimInternal): Promise<boolean> => { 
        return scrim.replayFilesCollected === await this.getNumGames(scrim);
    }
    addReplaysCollected = async (scrim: ScrimInternal, count: number): Promise<boolean> => {
        scrim.replayFilesCollected += count;
        return await this.scrimManagerService.saveScrim(scrim);
    }
    removeReplaysCollected = async (scrim: ScrimInternal, count: number): Promise<boolean> => {
        scrim.replayFilesCollected -= count;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    resetReplays = async (scrim: ScrimInternal): Promise<boolean> => { 
        scrim.ballchasingResponses = [];
        scrim.replayFilesCollected = 0;
        return await this.scrimManagerService.saveScrim(scrim);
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

    isRequeueAllowed = async (scrim: ScrimInternal): Promise<boolean> => { 
        const legalStates = [
            ScrimState.CHECK_REPLAYS,
            ScrimState.AWAIT_BALLCHASING,
            ScrimState.PULL_REPLAY_DATA,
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
        return channel?.messages.fetch(scrim.setupMessageId);
    }

    setQueueMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.queueMessageChannelId = message.channel.id;
        scrim.queueMessageId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getQueueMessage = async (scrim: ScrimInternal): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.queueMessageChannelId) as TextChannel;
        return channel?.messages.fetch(scrim.queueMessageId);
    }

    setPingsMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.pingsMessageChannelId = message.channel.id;
        scrim.pingsMessageId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getPingsMessage = async (scrim: ScrimInternal): Promise<Message | undefined> => {
        if (!scrim.pingsMessageChannelId || !scrim.pingsMessageId) {return;}
        const channel = this.discordClient.channels.cache.get(scrim.pingsMessageChannelId) as TextChannel;
        return channel?.messages.fetch(scrim.pingsMessageId);
    }
    clearPingsMessage = async (scrim: ScrimInternal): Promise<boolean> => { 
        scrim.messageIds = scrim.messageIds.filter(e => e !== scrim.pingsMessageId);
        delete scrim.pingsMessageId;
        delete scrim.pingsMessageChannelId;
        return await this.scrimManagerService.saveScrim(scrim);
    }

    setLobbyMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.lobbyMessageChannelId = message.channel.id;
        scrim.lobbyMessageId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getLobbyMessage = async (scrim: ScrimInternal): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.lobbyMessageChannelId) as TextChannel;
        return channel?.messages.fetch(scrim.lobbyMessageId);
    }

    setPendingMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.pendingMessageChannelId = message.channel.id;
        scrim.pendingMessageId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getPendingMessage = async (scrim: ScrimInternal): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.pendingMessageChannelId) as TextChannel;
        return channel?.messages.fetch(scrim.pendingMessageId);
    }

    setReplayErrorMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.replayErrorMessageId = message.channel.id;
        scrim.replayErrorMessageChannelId = message.id;
        scrim.messageIds.push(message.id);
        return await this.scrimManagerService.saveScrim(scrim);
    }
    getReplayErrorMessage = async (scrim: ScrimInternal): Promise<Message | undefined> => {
        const channel = this.discordClient.channels.cache.get(scrim.replayErrorMessageChannelId) as TextChannel;
        return channel?.messages.fetch(scrim.replayErrorMessageId);
    }
}