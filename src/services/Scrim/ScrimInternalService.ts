import {Client, DMChannel, Message, MessageReaction, Snowflake, TextChannel, User} from "discord.js";
import {inject, injectable} from "inversify";
import {League} from "../../models/db/Enums/League";
import {Mode, modeToInt} from "../../models/db/Enums/Mode";
import {Player} from "../../models/db/Player/Player.type";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {Collected, RawCollected, ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../models/internal/Scrim/ScrimState";
import {ScrimType} from "../../models/db/Enums/ScrimType";
import {BallchasingUploadResponse} from "../Ballchasing/BallchasingService";
import {IPlayerService} from "../Player/PlayerService";
import {ISeasonService} from "../Season/SeasonService";
import {ISeriesReplayService} from "../SeriesReplay/SeriesReplayService";
import {TYPES} from "../types";
import {IScrimManagerService} from "./ScrimManagerService";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import {CollectorHelperFunctionOutput, CollectorHelperExitStatus} from "../../bot/helpers/CollectorHelpers";
import {Unicode} from "../../models/db/Enums/Unicode";
import {Platform} from "../../models/db/Enums/Platform";
import {BallchasingApiResponse} from "../../models/internal/BallchasingApiResponse/BallchasingApiResponse";
import {Color} from "../../models/db/Enums/Color";
import {ScrimSettings} from "../../models/internal/Scrim/ScrimSettings";

export interface IScrimInternalService {

    setLogTitle(scrim: ScrimInternal, title: string): Promise<boolean>;

    getLogString(scrim: ScrimInternal): Promise<string>;

    setState(scrim: ScrimInternal, state: ScrimState): Promise<boolean>;

    /**
     * Used to check if message edits need to be made throughout the funnel.
     */
    clean(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Set a cancel reason.
     * Any state change will check this field and force-quit the scrim if it exists.
     * If there is already a cancel reason, this will not overwrite it unless specified to do so.
     */
    setCancelReason(scrim: ScrimInternal, reason: string, overwrite?: boolean): Promise<boolean>;

    /**
     * Collect a reaction and save it to the scrim.
     * Reciprocate the reaction so later reactions are more user-friendly.
     * Optionally try to delete the reaction.
     */
    collectReaction(scrim: ScrimInternal, remove?: boolean): (reaction: MessageReaction, user: User) => Promise<CollectorHelperFunctionOutput>;

    /**
     * Collect a message and save it to the scrim.
     * Optionally try to delete the message.
     */
    collectMessage(scrim: ScrimInternal, remove?: boolean): (message: Message) => Promise<CollectorHelperFunctionOutput>;

    /**
     * Called on new scrims to safely apply default settings.
     */
    applySettings(scrim: ScrimInternal, settings: ScrimSettings): Promise<boolean>;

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

    hasTimedOut(scrim: ScrimInternal): Promise<boolean>;

    getAuthor(scrim: ScrimInternal): Promise<Player>;

    /**
     * Returns every player in the scrim.
     */
    getPlayers(scrim: ScrimInternal, populate?: boolean | string[]): Promise<Array<Player>>;

    /**
     * Return true if casual, otherwise ensure all leagues match.
     */
    isLeagueAllowedToJoin(scrim: ScrimInternal, player: Player): Promise<boolean>;

    /**
     * Returns true if the player is queued in the provided scrim.
     */
    isQueued(scrim: ScrimInternal, player: Player): Promise<boolean>;

    getHost(scrim: ScrimInternal, populate?: boolean | string[]): Promise<Player>;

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

    hasPcPlayer(scrim: ScrimInternal): Promise<boolean>;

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

    setIsCasualIfLegal(scrim: ScrimInternal, bool: boolean): Promise<boolean>;

    setNumGamesIfLegal(scrim: ScrimInternal, number: number): Promise<boolean>;

    /**
     * ScrimType can't be changed if the mode is set to SOLO.
     */
    setTypeAndNumGamesIfLegal(scrim: ScrimInternal, scrimType: ScrimType): Promise<boolean>;

    /**
     * Mode can't be SOLO if the ScrimType is not casual.
     */
    setModeAndNumGamesIfLegal(scrim: ScrimInternal, mode: Mode): Promise<boolean>;

    setIsHostedIfLegal(scrim: ScrimInternal, bool: boolean): Promise<boolean>;

    setHost(scrim: ScrimInternal, player: Player): Promise<boolean>;

    /**
     * We only need a new host if the current host is no longer on the player list, and the scrim is not hosted by the author.
     */
    setRandomHostIfNeeded(scrim: ScrimInternal): Promise<boolean>;

    setLeagueIfLegal(scrim: ScrimInternal, league: League): Promise<boolean>;

    getNumSpots(scrim: ScrimInternal): Promise<number>;

    setDevMode(scrim: ScrimInternal): Promise<boolean>;

    getSpotsRemaining(scrim: ScrimInternal): Promise<number>;

    setExpectedReplayCount(scrim: ScrimInternal, num: number): Promise<boolean>;

    setSubmitter(scrim: ScrimInternal, player: Player): Promise<boolean>;

    getSubmitter(scrim: ScrimInternal): Promise<Player | undefined>;

    getNumReplays(scrim: ScrimInternal): Promise<number>;

    pushReplayUploadResponses(scrim: ScrimInternal, responses: Array<BallchasingUploadResponse>): Promise<boolean>;

    getReplayUploadResponses(scrim: ScrimInternal): Promise<Array<BallchasingUploadResponse>>;

    hasUploadedAllReplays(scrim: ScrimInternal): Promise<boolean>;

    pushReplayDownloadResponses(scrim: ScrimInternal, responses: Array<BallchasingApiResponse>): Promise<boolean>;

    getReplayDownloadResponses(scrim: ScrimInternal): Promise<Array<BallchasingApiResponse>>;

    hasDownloadedAllReplays(scrim: ScrimInternal): Promise<boolean>;

    setSeriesReplays(scrim: ScrimInternal, replays: Array<SeriesReplay>): Promise<boolean>;

    getSeriesReplays(scrim: ScrimInternal): Promise<Array<SeriesReplay>>;

    hasCollectedAllReplays(scrim: ScrimInternal): Promise<boolean>;

    addReplaysCollected(scrim: ScrimInternal, count: number): Promise<boolean>;

    setResetReplaysReason(scrim: ScrimInternal, reason: string): Promise<boolean>;

    resetReplays(scrim: ScrimInternal): Promise<boolean>;

    setReplaysVerified(scrim: ScrimInternal, bool?: boolean): Promise<boolean>;

    /**
     * Uses the ScrimManagerService to create random lobby information.
     */
    generateLobbyInfo(scrim: ScrimInternal): Promise<boolean>;

    getCollected(scrim: ScrimInternal): Promise<Array<Collected>>;

    pushCollected(scrim: ScrimInternal, reaction?: MessageReaction, user?: User, message?: Message): Promise<boolean>;

    clearCollected(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Get an array of IReplayTeams, showing who was BLUE and ORANGE for each replay.
     */
    getReplayTeams(scrim: ScrimInternal): Promise<Array<IReplayTeams>>;

    setBaseScrimPoints(scrim: ScrimInternal): Promise<boolean>;

    getExpectedReplayTeams(scrim: ScrimInternal): Promise<Array<IReplayTeams>>;

    getPlayerRecords(scrim: ScrimInternal): Promise<Array<SeriesPlayerRecord>>;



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
}

@injectable()
export class ScrimInternalService implements IScrimInternalService {
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.SeasonService) seasonService: ISeasonService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.SeriesReplayService) seriesReplayService: ISeriesReplayService;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;

    setLogTitle = async (scrim: ScrimInternal, title: string): Promise<boolean> => {
        scrim.logTitle = title;
        return true;
    }

    getLogString = async (scrim: ScrimInternal): Promise<string> => {
        const author = await this.getAuthor(scrim);
        const host = await this.getHost(scrim);
        const players = await this.getPlayers(scrim);

        return `AUTHOR  : ${author.name}
HOST    : ${host.name}
LEAGUE  : ${scrim.league}
PLAYERS : ${players.map(e => e.name).join(", ")}
STATE   : ${scrim.state}
TYPE    : ${scrim.scrimType}`;
    }

    setState = async (scrim: ScrimInternal, state: ScrimState): Promise<boolean> => {
        scrim.lastState = scrim.state;
        scrim.state = state;

        if (scrim.lastState === ScrimState.FULL) {
            scrim.filledAt = new Date();
        }
        return true;
    }

    clean = async (scrim: ScrimInternal): Promise<boolean> => {
        scrim.isDirty = false;
        return true;
    }

    setCancelReason = async (scrim: ScrimInternal, reason: string, overwrite = false): Promise<boolean> => {
        if (!scrim.cancelReason ||
            (scrim.cancelReason && overwrite)) {
            scrim.cancelReason = reason;
        }
        return true;
    }

    collectReaction = (scrim: ScrimInternal, remove = true) => async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        if (remove && reaction.message.channel.type !== "dm") {
            reaction.users.remove(user.id);
        }

        // If the bot hasn't reacted with this emoji
        if (this.discordClient.user && !reaction.users.cache.get(this.discordClient.user.id)) {
            // and the emoji is one we know of
            for (const unicode of Object.values(Unicode)) {
                if (unicode === `${reaction.emoji.name}`) {
                    // try to reciprocate the reaction
                    reaction.message.react(reaction.emoji.name)
                        .catch(e =>
                            this.dls.reportException(e, `${scrim.state} Error reciprocating reaction`)
                        );
                    break;
                }
            }
        }

        await this.pushCollected(scrim, reaction, user);
        return [CollectorHelperExitStatus.WAIT];
    }

    collectMessage = (scrim: ScrimInternal, remove = true) => async (message: Message): Promise<CollectorHelperFunctionOutput> => {
        if (remove && message.deletable) {
            message.delete();
        }

        await this.pushCollected(scrim, undefined, undefined, message);
        return [CollectorHelperExitStatus.WAIT];
    }

    applySettings = async (scrim: ScrimInternal, settings: ScrimSettings): Promise<boolean> => {
        if (Object.prototype.hasOwnProperty.call(settings, "isCasual")) {
            await this.setIsCasualIfLegal(scrim, settings.isCasual);
        }
        if (Object.prototype.hasOwnProperty.call(settings, "scrimType")) {
            await this.setTypeAndNumGamesIfLegal(scrim, settings.scrimType);
        }
        if (Object.prototype.hasOwnProperty.call(settings, "mode")) {
            await this.setModeAndNumGamesIfLegal(scrim, settings.mode);
            scrim.mode = settings.mode;
        }
        if (Object.prototype.hasOwnProperty.call(settings, "numGames")) {
            await this.setNumGamesIfLegal(scrim, settings.numGames);
        }
        if (Object.prototype.hasOwnProperty.call(settings, "isHosted")) {
            await this.setIsHostedIfLegal(scrim, settings.isHosted);
        }

        return true;
    }

    setCollectConfirmationFrom = async (scrim: ScrimInternal, players: Array<Player>): Promise<boolean> => {
        scrim.collectConfirmationFrom = players.map(e => e.discordId);
        scrim.hasConfirmed = [];
        return true;
    }
    getCollectConfirmationFrom = async (scrim: ScrimInternal): Promise<Array<Player> | undefined> => {
        if (scrim.collectConfirmationFrom.length) {
            return await Promise.all(
                scrim.collectConfirmationFrom.map(e => this.playerService.getPlayerByDiscordId(e))
            );
        }
    }
    collectConfirmation = async (scrim: ScrimInternal, player: Player): Promise<boolean> => {
        if (!scrim.collectConfirmationFrom.includes(player.discordId)) {
            return false;
        }
        scrim.collectConfirmationFrom = scrim.collectConfirmationFrom.filter(e => e !== player.discordId);
        scrim.hasConfirmed.push(player.discordId);
        return true;
    }
    clearCollectConfirmationFrom = async (scrim: ScrimInternal): Promise<boolean> => {
        if (!scrim.collectConfirmationFrom.length) {
            return false;
        }
        scrim.collectConfirmationFrom = [];
        scrim.hasConfirmed = [];
        return true;
    }

    setLastReactor = async (scrim: ScrimInternal, snowflake: Snowflake): Promise<boolean> => {
        scrim.lastReactor = snowflake;
        return true;
    }
    clearLastReactor = async (scrim: ScrimInternal): Promise<boolean> => {
        delete scrim.lastReactor;
        return true;
    }

    setCollectPingsFrom = async (scrim: ScrimInternal, player: Player, asTeam = true): Promise<boolean> => {
        scrim.collectPingsFrom = player.discordId;
        scrim.collectPingsAsTeam = asTeam;
        return true;
    }
    getCollectPingsFrom = async (scrim: ScrimInternal): Promise<Player | undefined> => {
        if (scrim.collectPingsFrom) {
            return await this.playerService.getPlayerByDiscordId(scrim.collectPingsFrom);
        }
    }
    clearCollectPingsFrom = async (scrim: ScrimInternal): Promise<boolean> => {
        delete scrim.collectPingsFrom;
        delete scrim.collectPingsAsTeam;
        return true;
    }

    setCreatedTime = async (scrim: ScrimInternal): Promise<boolean> => {
        scrim.createdTime = new Date();
        return true;
    }

    hasTimedOut = async (scrim: ScrimInternal): Promise<boolean> => {
        // If the scrim has been filled for 2 hours, it has timed out
        if (scrim.filledAt && await this.isFull(scrim)) {
            if ((+new Date()) > (+new Date(scrim.filledAt) + (scrim.filledAtTimeOut))) {
                return true;
            }
        }

        return false;
    }

    getAuthor = async (scrim: ScrimInternal): Promise<Player> => { 
        return await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId);
    }

    isQueued = async (scrim: ScrimInternal, player: Player): Promise<boolean> => {
        return scrim.playerDiscordIds.includes(player.discordId);
    }

    getHost = async (scrim: ScrimInternal, populate: boolean | string[] = false): Promise<Player> => { 
        return this.playerService.getPlayerByDiscordId(scrim.hostDiscordId, populate);
    }

    getPlayers = async (scrim: ScrimInternal, populate: boolean | string[] = false): Promise<Array<Player>> => {
        return await Promise.all(
            scrim.playerDiscordIds.map(e => this.playerService.getPlayerByDiscordId(e, populate))
        );
    }

    isLeagueAllowedToJoin = async (scrim: ScrimInternal, player: Player): Promise<boolean> => { 
        if (scrim.isCasual) {return true;}
        else {return player.league === scrim.league;}
    }

    addPlayer = async (scrim: ScrimInternal, player: Player): Promise<boolean> => {
        scrim.isDirty = true;
        scrim.playerDiscordIds.push(player.discordId);
        return true;
    }

    addPlayers = async (scrim: ScrimInternal, players: Array<Player>): Promise<boolean> => {
        scrim.isDirty = true;
        scrim.playerDiscordIds.push(...(players.map(p => p.discordId)));
        return true;
    }

    removePlayer = async (scrim: ScrimInternal, player: Player): Promise<boolean> => {
        scrim.isDirty = true;
        scrim.playerDiscordIds.splice(scrim.playerDiscordIds.indexOf(player.discordId), 1);
        await this.scrimManagerService.purgeScrimBySnowflake(player.discordId);
        return true;
    }

    removePlayers = async (scrim: ScrimInternal, players: Array<Player>): Promise<boolean> => {
        scrim.isDirty = true;
        const playerIds = players.map(p => p.discordId);
        scrim.playerDiscordIds = scrim.playerDiscordIds.filter(e => !playerIds.includes(e));
        await Promise.all(playerIds.map(async e => this.scrimManagerService.purgeScrimBySnowflake(e)));
        return true;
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

    hasPcPlayer = async (scrim: ScrimInternal): Promise<boolean> => { 
        const playersAndHost = [...await this.getPlayers(scrim, ["accounts"]), await this.getHost(scrim, ["accounts"])];
        for (const player of playersAndHost) { 
            const bool = Boolean(player.accounts.getItems()
                .find(e => e.platform === Platform.STEAM || e.platform === Platform.EPIC));
            if (bool) { 
                return true;
            }
        }
        return false;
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
            case ScrimType.BEST_OF: {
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
        return true;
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

        return true;
    }

    getTeamBlue = async (scrim: ScrimInternal): Promise<Array<Player>> => {
        return Promise.all(
            (scrim.teams[0] || []).map(e => this.playerService.getPlayerByDiscordId(e))
        );
    }

    getTeamOrange = async (scrim: ScrimInternal): Promise<Array<Player>> => {
        return Promise.all(
            (scrim.teams[1] || []).map(e => this.playerService.getPlayerByDiscordId(e))
        );
    }

    getNumGamesString = async (scrim: ScrimInternal): Promise<string> => {
        return `${scrim.scrimType === ScrimType.ROUND_ROBIN ? "Series of" : "Best of"} ${scrim.numGames}`;
    }

    setNumGamesIfLegal = async (scrim: ScrimInternal, num: number): Promise<boolean> => {
        if (scrim.numGames === num) {
            return false;
        }
        // Type validations
        switch (scrim.scrimType) {
            case ScrimType.BEST_OF:
                if (scrim.isCasual &&
                    num % 2 === 1) {
                    break;
                }
                else if ([5, 7].includes(num)) {
                    break;
                }
                return false;
            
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
        }

        scrim.isDirty = true;
        scrim.numGames = num;
        return true; 
    }

    setIsCasualIfLegal = async (scrim: ScrimInternal, bool: boolean): Promise<boolean> => { 
        if (scrim.isCasual === bool) { 
            return false;
        }

        // Set the boolean first because later validations require it
        scrim.isDirty = true;
        scrim.isCasual = bool;

        // Competitive validations
        if (!bool) {
            // Force doubles and numGames if Mode is SOLOS and numGames isn't legal
            if (scrim.mode === Mode.SOLO) {
                await this.setModeAndNumGamesIfLegal(scrim, Mode.DOUBLES);
            }
            if (scrim.scrimType === ScrimType.BEST_OF &&
                ![5, 7].includes(scrim.numGames)) {
                await this.setNumGamesIfLegal(scrim, 5);
            }
        }

        // Set the league if this isn't hosted
        if (!scrim.isHostedByAuthor) {
            await this.resetLeague(scrim);
        }

        return true;
    }

    setTypeAndNumGamesIfLegal = async (scrim: ScrimInternal, scrimType: ScrimType): Promise<boolean> => {
        if (scrim.scrimType === scrimType) {
            return false;
        }
        // Type validations
        switch (scrimType) { 
            case ScrimType.BEST_OF:
                // Force casual if this is Best Of and off-season
                if (!scrim.isCasual && !(await this.seasonService.getCurrentSeason())) {
                    await this.setIsCasualIfLegal(scrim, false);
                }
                break;
            
            case ScrimType.ROUND_ROBIN:
                // Force doubles if this is Round Robin and Solos
                if (scrim.mode === Mode.SOLO) { 
                    await this.setModeAndNumGamesIfLegal(scrim, Mode.DOUBLES);
                }
                break;
        }

        scrim.isDirty = true;
        scrim.scrimType = scrimType;
        switch (scrim.scrimType) {
            // If this is Best Of, and we have an even amount of games, 
            // or this is competitive and we have a non-Bo5/Bo7,
            // set numGames to 5.
            case ScrimType.BEST_OF:
                if (scrim.numGames % 2 !== 1 ||
                    (!scrim.isCasual && ![5, 7].includes(scrim.numGames))) {
                    return await this.setNumGamesIfLegal(scrim, 5);
                }
                return false;

            // If this is round robin, ensure numGames is 3 or 4
            case ScrimType.ROUND_ROBIN:
                if (scrim.mode === Mode.DOUBLES) {
                    return await this.setNumGamesIfLegal(scrim, 3);
                }
                else if (scrim.mode === Mode.STANDARD) {
                    return await this.setNumGamesIfLegal(scrim, 4);
                }
                else {
                    return false;
                }

            default:
                return false;
        }
    }

    setModeAndNumGamesIfLegal = async (scrim: ScrimInternal, mode: Mode): Promise<boolean> => {
        if (scrim.mode === mode) {
            return false;
        }
        // Force Casual and Best Of if Mode is SOLOS
        if (mode === Mode.SOLO) { 
            await this.setIsCasualIfLegal(scrim, true);
            await this.setTypeAndNumGamesIfLegal(scrim, ScrimType.BEST_OF);
        }

        scrim.isDirty = true;
        scrim.mode = mode;

        // ScrimType validations
        switch (scrim.scrimType) { 
            case ScrimType.ROUND_ROBIN:
                if (mode === Mode.DOUBLES) {
                    await this.setNumGamesIfLegal(scrim, 3);
                }
                if (mode === Mode.STANDARD) {
                    await this.setNumGamesIfLegal(scrim, 4);
                }
                break;
            
            case ScrimType.BEST_OF:
                if (!scrim.isCasual &&
                    ![5, 7].includes(scrim.numGames)) { 
                    await this.setNumGamesIfLegal(scrim, 5);
                }
                break;
        }
        
        return true;
    }

    setIsHostedIfLegal = async (scrim: ScrimInternal, bool: boolean): Promise<boolean> => {
        if (scrim.isHostedByAuthor === bool ||
            !scrim.authorCanHost) {
            return false;
        }
        // If we're switching to hosted, remove the author as a player
        // Otherwise, add the author as a player and set the league to their league
        const author = await this.getAuthor(scrim);
        if (bool) {
            await this.removePlayer(scrim, author);
        }
        else { 
            if (!await this.isQueued(scrim, author)) {
                await this.addPlayer(scrim, author);
            }
            await this.resetLeague(scrim);
        }
        scrim.isDirty = true;
        scrim.isHostedByAuthor = bool;
        return true;
    }
    
    setHost = async (scrim: ScrimInternal, player: Player): Promise<boolean> => {
        if (scrim.hostDiscordId === player.discordId) {
            return false;
        }
        scrim.isDirty = true;
        scrim.hostDiscordId = player.discordId;
        return true;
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

    resetLeague = async (scrim: ScrimInternal): Promise<boolean> => {
        if (scrim.isCasual) {
            scrim.league = League.UNKNOWN;
        }
        else {
            const host = await this.getHost(scrim);
            scrim.league = host.league;
        }

        scrim.isDirty = true;
        return true;
    }

    setLeagueIfLegal = async (scrim: ScrimInternal, league: League): Promise<boolean> => {
        if (scrim.league === league) {
            return false;
        }
        if (!scrim.isHostedByAuthor || scrim.isCasual) {
            return false;
        }

        scrim.isDirty = true;
        scrim.league = league;
        return true;
    }

    getNumSpots = async (scrim: ScrimInternal): Promise<number> => {
        return modeToInt(scrim.mode) * 2;
    }

    setDevMode = async (scrim: ScrimInternal): Promise<boolean> => {
        scrim.isDirty = true;
        scrim.isCasual = false;
        scrim.numGames = 3;
        scrim.mode = Mode.SOLO;
        scrim.scrimType = ScrimType.BEST_OF;
        scrim.isHostedByAuthor = false;
        return true;
    }

    generateLobbyInfo = async (scrim: ScrimInternal): Promise<boolean> => {
        scrim.lobbyName = "mle";
        scrim.lobbyPass = this.pGen.get(await this.scrimManagerService.getScrimCount());
        return true;
    }

    getSpotsRemaining = async (scrim: ScrimInternal): Promise<number> => {
        return await this.getNumSpots(scrim) - scrim.playerDiscordIds.length;
    }

    setExpectedReplayCount = async (scrim: ScrimInternal, num: number): Promise<boolean> => { 
        scrim.expectedReplayCount = num;
        return true;
    }

    setSubmitter = async (scrim: ScrimInternal, player: Player): Promise<boolean> => { 
        scrim.submitterDiscordId = player.discordId;
        return true;
    }
    getSubmitter = async (scrim: ScrimInternal): Promise<Player | undefined> => {
        if (!scrim.submitterDiscordId) {return;}
        return await this.playerService.getPlayerByDiscordId(scrim.submitterDiscordId);
    }

    getNumReplays = async (scrim: ScrimInternal): Promise<number> => {
        await this.dls.debug(`Expected Count: ${scrim.expectedReplayCount}\nNumber of Games: ${scrim.numGames}`, "getNumReplays");
        return scrim.expectedReplayCount ?? scrim.numGames;
    }

    hasCollectedAllReplays = async (scrim: ScrimInternal): Promise<boolean> => {
        const expectedNum = await this.getNumReplays(scrim);
        await this.dls.debug(`Games Collected: ${scrim.replayFilesCollected}\nExpected: ${expectedNum}`, "hasCollectedAllReplays");
        return scrim.replayFilesCollected === expectedNum;
    }
    addReplaysCollected = async (scrim: ScrimInternal, count: number): Promise<boolean> => {
        scrim.replayFilesCollected += count;
        return true;
    }

    pushReplayUploadResponses = async (scrim: ScrimInternal, responses: Array<BallchasingUploadResponse>): Promise<boolean> => {
        scrim.replayUploadResponses = responses;
        return true;
    }
    getReplayUploadResponses = async (scrim: ScrimInternal): Promise<Array<BallchasingUploadResponse>> => {
        return scrim.replayUploadResponses;
    }
    hasUploadedAllReplays = async (scrim: ScrimInternal): Promise<boolean> => {
        return scrim.replayUploadResponses.length === await this.getNumReplays(scrim);
    }

    pushReplayDownloadResponses = async (scrim: ScrimInternal, responses: Array<BallchasingApiResponse>): Promise<boolean> => {
        scrim.replayDownloadResponses = responses;
        return true;
    }
    getReplayDownloadResponses = async (scrim: ScrimInternal): Promise<Array<BallchasingApiResponse>> => {
        return scrim.replayDownloadResponses;
    }
    hasDownloadedAllReplays = async (scrim: ScrimInternal): Promise<boolean> => {
        return (scrim.expectedReplayCount ?? scrim.numGames) === scrim.replayDownloadResponses.length;
    }

    setSeriesReplays = async (scrim: ScrimInternal, replays: Array<SeriesReplay>): Promise<boolean> => {
        scrim.seriesReplays = replays;
        return true;
    }
    getSeriesReplays = async (scrim: ScrimInternal): Promise<Array<SeriesReplay>> => {
        try {
            return scrim.seriesReplays.sort((a, b) => (+new Date(a.played)) - (+new Date(b.played)));
        }
        catch { 
            return scrim.seriesReplays;
        }
    }

    setResetReplaysReason = async (scrim: ScrimInternal, reason: string): Promise<boolean> => { 
        scrim.resetReplaysReason = reason;
        return true;
    }

    resetReplays = async (scrim: ScrimInternal): Promise<boolean> => {
        await this.dls.debug("Resetting scrim replays.", scrim.state);
        scrim.seriesReplays = [];
        scrim.replayUploadResponses = [];
        scrim.replayDownloadResponses = [];
        scrim.replayFilesCollected = 0;
        scrim.replaysVerified = false;
        delete scrim.expectedReplayCount;
        delete scrim.replayMessageId;
        delete scrim.replayMessageChannelId;
        delete scrim.submitterDiscordId;
        delete scrim.resetReplaysReason;
        return true;
    }

    setReplaysVerified = async (scrim: ScrimInternal, bool = true): Promise<boolean> => { 
        if (scrim.replaysVerified === bool) { 
            return false;
        }
        scrim.replaysVerified = bool;
        return true;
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
        return true;
    }
    clearCollected = async (scrim: ScrimInternal): Promise<boolean> => {
        scrim.collected.length = 0;
        return true;
    }

    async getExpectedReplayTeams(scrim: ScrimInternal): Promise<Array<IReplayTeams>> { 
        const replayTeams: Array<IReplayTeams> = [];
        switch (scrim.scrimType) {
            case ScrimType.BEST_OF: {
                const replayTeam: IReplayTeams = {
                    blue: await this.getTeamBlue(scrim),
                    orange: await this.getTeamOrange(scrim)
                };
                for (let i = 0; i < scrim.replayFilesCollected; i++) { 
                    replayTeams.push(replayTeam);
                }
                break;
            }

            case ScrimType.ROUND_ROBIN: {
                const players = await this.getPlayers(scrim);
                for (const game of scrim.gameOrder) {
                    replayTeams.push({
                        blue: players.filter(e => game[0].includes(e.discordId)),
                        orange: players.filter(e => game[1].includes(e.discordId))
                    });
                }
                break;
            }
        }
        return replayTeams;
    }

    async getPlayerRecords(scrim: ScrimInternal): Promise<Array<SeriesPlayerRecord>> {
        const players = await this.getPlayers(scrim);
        const sprArray = players.map(e => new SeriesPlayerRecord(e));
        for (const sr of scrim.seriesReplays) {
            if (!sr.playerCoreStatsArray) {
                throw new Error("Expected playerCoreStatsArray not found.");
            }

            for (let i = 0; i < sprArray.length; i++) {
                const pcs = sr.playerCoreStatsArray.find(e => e.player as unknown as number === sprArray[i].player.id);
                if (!pcs) {
                    continue;
                }

                sprArray[i].goals += pcs.goals;
                sprArray[i].assists += pcs.assists;
                sprArray[i].saves += pcs.saves;
                sprArray[i].shots += pcs.shots;

                sprArray[i].games++;
                pcs.color === sr.winningColor
                    ? sprArray[i].wins++
                    : sprArray[i].losses++;
            }
        }

        return sprArray.sort((a, b) => {
            return b.wins !== a.wins
                ? b.wins - a.wins
                : Number(b.mvpr()) - Number(a.mvpr());
        });
    }

    async getReplayTeams(scrim: ScrimInternal): Promise<Array<IReplayTeams>> {
        const replayTeams: Array<IReplayTeams> = [];
        for (const sr of scrim.seriesReplays) {
            if (!sr.playerCoreStatsArray) {
                throw new Error("Expected PlayerCoreStatsArray not found!");
            }

            const replayTeam: IReplayTeams = {
                blue: [],
                orange: []
            };
            for (const pcs of sr.playerCoreStatsArray) {

                // For some reason, pcs.player is just a number, but the IDE thinks it's a Player?
                // No idea why that's happening, probably has to do with the redis serialization issues.
                // as unknown as number works here
                const pcsPlayer = await this.playerService.getPlayerById(pcs.player as unknown as number);
                switch (pcs.color) {
                    case Color.BLUE:
                        replayTeam.blue.push(pcsPlayer);
                        break;
                    case Color.ORANGE:
                        replayTeam.orange.push(pcsPlayer);
                        break;
                }
            }
            replayTeams.push(replayTeam);
        }
        return replayTeams;
    }

    setBaseScrimPoints = async (scrim: ScrimInternal): Promise<boolean> => {
        switch (scrim.scrimType) {
            case ScrimType.BEST_OF:
                scrim.baseScrimPoints = 5;
                break;
            
            case ScrimType.ROUND_ROBIN:
                scrim.baseScrimPoints = 6;
                break;
            
            default:
                scrim.baseScrimPoints = 0;
                break;
        }
        return true;
    }

    setSetupMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.setupMessageChannelId = message.channel.id;
        scrim.setupMessageId = message.id;
        scrim.messageIds.push(message.id);
        return true;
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
        return true;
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
        return true;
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
        return true;
    }

    setPendingMessage = async (scrim: ScrimInternal, message: Message): Promise<boolean> => {
        scrim.pendingMessageChannelId = message.channel.id;
        scrim.pendingMessageId = message.id;
        scrim.messageIds.push(message.id);
        return true;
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
        return true;
    }
    getReplayMessage = async (scrim: ScrimInternal): Promise<Message | undefined> => {
        if (!scrim.replayMessageChannelId || !scrim.replayMessageId) {
            await this.dls.debug("Unable to find a messageChannelId or a messageId!", "getReplayMessage");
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
        return true;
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

    private pGen = new PasswordGenerator();
}

class PasswordGenerator {
    private availablePasswords: Array<number>;

    constructor() {
        const tempSet = new Set<number>();
        while (tempSet.size < 1000) {
            tempSet.add(Math.floor(Math.random() * 90000) + 10000);
        }
        this.availablePasswords = [...tempSet];
    }

    get(scrimId: number): string {
        return this.availablePasswords[scrimId % this.availablePasswords.length].toString();
    }
}

export interface IReplayTeams {
    blue: Array<Player>;
    orange: Array<Player>;
}

export class SeriesPlayerRecord {
    player: Player;
    goals = 0;
    assists = 0;
    saves = 0;
    shots = 0;
    games = 0;
    wins = 0;
    losses = 0;

    constructor(player: Player) {
        this.player = player;
    }

    mvpr = (): string => ((this.goals + (this.assists * 0.75) + (this.saves * 0.6) + (this.shots / 3)) / this.games).toFixed(3).padStart(6, " ");
}
