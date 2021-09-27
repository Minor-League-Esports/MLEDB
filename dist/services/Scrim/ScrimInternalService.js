"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SeriesPlayerRecord = exports.ScrimInternalService = void 0;
const discord_js_1 = require("discord.js");
const inversify_1 = require("inversify");
const League_1 = require("../../models/db/Enums/League");
const Mode_1 = require("../../models/db/Enums/Mode");
const ScrimState_1 = require("../../models/internal/Scrim/ScrimState");
const ScrimType_1 = require("../../models/db/Enums/ScrimType");
const types_1 = require("../types");
const CollectorHelpers_1 = require("../../bot/helpers/CollectorHelpers");
const Unicode_1 = require("../../models/db/Enums/Unicode");
const Platform_1 = require("../../models/db/Enums/Platform");
const Color_1 = require("../../models/db/Enums/Color");
let ScrimInternalService = class ScrimInternalService {
    constructor() {
        this.setLogTitle = async (scrim, title) => {
            scrim.logTitle = title;
            return true;
        };
        this.getLogString = async (scrim) => {
            const author = await this.getAuthor(scrim);
            const host = await this.getHost(scrim);
            const players = await this.getPlayers(scrim);
            return `AUTHOR  : ${author.name}
HOST    : ${host.name}
CASUAL  : ${scrim.isCasual}
LEAGUE  : ${scrim.league}
PLAYERS : ${players.map(e => e.name).join(", ")}
STATE   : ${scrim.state}
TYPE    : ${scrim.scrimType}`;
        };
        this.setState = async (scrim, state) => {
            scrim.lastState = scrim.state;
            scrim.state = state;
            if (scrim.lastState === ScrimState_1.ScrimState.FULL) {
                scrim.filledAt = new Date();
            }
            return true;
        };
        this.clean = async (scrim) => {
            scrim.isDirty = false;
            return true;
        };
        this.setCancelReason = async (scrim, reason, overwrite = false) => {
            if (!scrim.cancelReason ||
                (scrim.cancelReason && overwrite)) {
                scrim.cancelReason = reason;
            }
            return true;
        };
        this.collectReaction = (scrim, remove = true) => async (reaction, user) => {
            if (remove && reaction.message.channel.type !== "dm") {
                reaction.users.remove(user.id);
            }
            // If the bot hasn't reacted with this emoji
            if (this.discordClient.user && !reaction.users.cache.get(this.discordClient.user.id)) {
                // and the emoji is one we know of
                for (const unicode of Object.values(Unicode_1.Unicode)) {
                    if (unicode === `${reaction.emoji.name}`) {
                        // try to reciprocate the reaction
                        reaction.message.react(reaction.emoji.name)
                            .catch(e => this.ls.reportException(e, `${scrim.state} Error reciprocating reaction`));
                        break;
                    }
                }
            }
            await this.pushCollected(scrim, reaction, user);
            return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT];
        };
        this.collectMessage = (scrim, remove = true) => async (message) => {
            if (remove && message.deletable) {
                message.delete();
            }
            await this.pushCollected(scrim, undefined, undefined, message);
            return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT];
        };
        this.applySettings = async (scrim, settings) => {
            if (Object.prototype.hasOwnProperty.call(settings, "isCasual")) {
                await this.setIsCasualIfLegal(scrim, settings.isCasual);
            }
            if (Object.prototype.hasOwnProperty.call(settings, "scrimType")) {
                await this.setTypeAndNumGamesIfLegal(scrim, settings.scrimType);
            }
            if (Object.prototype.hasOwnProperty.call(settings, "mode")) {
                await this.setModeAndNumGamesIfLegal(scrim, settings.mode);
            }
            if (Object.prototype.hasOwnProperty.call(settings, "numGames")) {
                await this.setNumGamesIfLegal(scrim, settings.numGames);
            }
            return true;
        };
        this.setCollectConfirmationFrom = async (scrim, players) => {
            scrim.collectConfirmationFrom = players.map(e => e.discordId);
            scrim.hasConfirmed = [];
            return true;
        };
        this.getCollectConfirmationFrom = async (scrim) => {
            if (scrim.collectConfirmationFrom.length) {
                return await Promise.all(scrim.collectConfirmationFrom.map(e => this.playerService.getPlayerByDiscordId(e)));
            }
        };
        this.collectConfirmation = async (scrim, player) => {
            if (!scrim.collectConfirmationFrom.includes(player.discordId)) {
                return false;
            }
            scrim.collectConfirmationFrom = scrim.collectConfirmationFrom.filter(e => e !== player.discordId);
            scrim.hasConfirmed.push(player.discordId);
            return true;
        };
        this.clearCollectConfirmationFrom = async (scrim) => {
            if (!scrim.collectConfirmationFrom.length) {
                return false;
            }
            scrim.collectConfirmationFrom = [];
            scrim.hasConfirmed = [];
            return true;
        };
        this.setCollectPingsFrom = async (scrim, player, asTeam = true) => {
            scrim.collectPingsFrom = player.discordId;
            scrim.collectPingsAsTeam = asTeam;
            return true;
        };
        this.getCollectPingsFrom = async (scrim) => {
            if (scrim.collectPingsFrom) {
                return await this.playerService.getPlayerByDiscordId(scrim.collectPingsFrom);
            }
        };
        this.clearCollectPingsFrom = async (scrim) => {
            delete scrim.collectPingsFrom;
            delete scrim.collectPingsAsTeam;
            return true;
        };
        this.setCreatedTime = async (scrim) => {
            scrim.createdTime = new Date();
            return true;
        };
        this.hasTimedOut = async (scrim) => {
            // If the scrim has been filled for 2 hours, it has timed out
            if (scrim.filledAt && await this.isFull(scrim)) {
                if ((+new Date()) > (+new Date(scrim.filledAt) + (scrim.filledAtTimeOut))) {
                    return true;
                }
            }
            return false;
        };
        this.getAuthor = async (scrim) => {
            return await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId);
        };
        this.isQueued = async (scrim, player) => {
            return scrim.playerDiscordIds.includes(player.discordId);
        };
        this.getHost = async (scrim, populate = false) => {
            return this.playerService.getPlayerByDiscordId(scrim.hostDiscordId, populate);
        };
        this.getPlayers = async (scrim, populate = false) => {
            return await Promise.all(scrim.playerDiscordIds.map(e => this.playerService.getPlayerByDiscordId(e, populate)));
        };
        this.isLeagueAllowedToJoin = async (scrim, player) => {
            if (scrim.isCasual) {
                return true;
            }
            else {
                return player.league === scrim.league;
            }
        };
        this.addPlayer = async (scrim, player) => {
            scrim.isDirty = true;
            scrim.playerDiscordIds.push(player.discordId);
            return true;
        };
        this.addPlayers = async (scrim, players) => {
            scrim.isDirty = true;
            scrim.playerDiscordIds.push(...(players.map(p => p.discordId)));
            return true;
        };
        this.removePlayer = async (scrim, player) => {
            scrim.isDirty = true;
            scrim.playerDiscordIds.splice(scrim.playerDiscordIds.indexOf(player.discordId), 1);
            await this.scrimManagerService.purgeScrimBySnowflake(player.discordId);
            return true;
        };
        this.removePlayers = async (scrim, players) => {
            scrim.isDirty = true;
            const playerIds = players.map(p => p.discordId);
            scrim.playerDiscordIds = scrim.playerDiscordIds.filter(e => !playerIds.includes(e));
            await Promise.all(playerIds.map(async (e) => this.scrimManagerService.purgeScrimBySnowflake(e)));
            return true;
        };
        this.addPlayersAsTeamIfLegal = async (scrim, players) => {
            if (scrim.teams.length > 2 || // there's no way to legally fit 3 distinct teams into a single scrim
                players.length > (0, Mode_1.modeToInt)(scrim.mode) || // too many players on the team
                (players.length + scrim.playerDiscordIds.length) > ((0, Mode_1.modeToInt)(scrim.mode) * 2)) { // not enough spaces left
                return false;
            }
            scrim.teams.push(players.map(p => p.discordId));
            return await this.addPlayers(scrim, players); // this will save the scrim and return the bool we need
        };
        this.getTeamByPlayer = async (scrim, player) => {
            const teamDiscordIds = scrim.teams.find(e => e.includes(player.discordId));
            if (teamDiscordIds === null || teamDiscordIds === void 0 ? void 0 : teamDiscordIds.length) {
                return Promise.all([
                    ...teamDiscordIds.map(async (e) => this.playerService.getPlayerByDiscordId(e))
                ]);
            }
        };
        this.removeTeamAndPlayersByPlayer = async (scrim, player) => {
            const removedTeam = await this.getTeamByPlayer(scrim, player);
            if (removedTeam) {
                scrim.teams = scrim.teams.filter(e => !e.includes(player.discordId));
                return await this.removePlayers(scrim, removedTeam);
            }
            else {
                return await this.removePlayer(scrim, player);
            }
        };
        this.hasPcPlayer = async (scrim) => {
            const playersAndHost = [...await this.getPlayers(scrim, ["accounts"]), await this.getHost(scrim, ["accounts"])];
            for (const player of playersAndHost) {
                const bool = Boolean(player.accounts.getItems()
                    .find(e => e.platform === Platform_1.Platform.STEAM || e.platform === Platform_1.Platform.EPIC));
                if (bool) {
                    return true;
                }
            }
            return false;
        };
        this.isFull = async (scrim) => {
            return (await this.getSpotsRemaining(scrim)) <= 0;
        };
        this.isEmpty = async (scrim) => {
            return (await this.getNumSpots(scrim)) === (await this.getSpotsRemaining(scrim));
        };
        this.shufflePlayers = async (scrim) => {
            const arr = scrim.playerDiscordIds.splice(0);
            for (let i = arr.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [arr[i], arr[j]] = [arr[j], arr[i]];
            }
            scrim.playerDiscordIds = arr;
        };
        this.generateTeams = async (scrim) => {
            var _a, _b;
            switch (scrim.scrimType) {
                // Set any pre-arranged teams randomly as team1 and team2.
                // For each vacancy on each team, shuffle the player list and find the first player with no team.
                case ScrimType_1.ScrimType.BEST_OF: {
                    const team1 = (_a = (Math.round(Math.random()) ? scrim.teams.shift() : scrim.teams.pop())) !== null && _a !== void 0 ? _a : [];
                    const team2 = (_b = scrim.teams.pop()) !== null && _b !== void 0 ? _b : [];
                    for (const team of [team1, team2]) {
                        while (team.length < (0, Mode_1.modeToInt)(scrim.mode)) {
                            await this.shufflePlayers(scrim);
                            const playerId = scrim.playerDiscordIds.find(e => ![...team1, ...team2].includes(e));
                            team.push(playerId);
                        }
                    }
                    scrim.teams = [team1, team2];
                    break;
                }
            }
            return true;
        };
        this.generateGameOrder = async (scrim) => {
            // If we're doing a round robin scrim, we need a game order
            // They don't have to be played / uploaded in order, but they do have to play every provided combination
            await this.shufflePlayers(scrim);
            if (scrim.scrimType === ScrimType_1.ScrimType.ROUND_ROBIN) {
                switch (scrim.mode) {
                    case Mode_1.Mode.DOUBLES: {
                        // There's probably a better way to write this, but at the end of the day this gets the job done.
                        scrim.gameOrder.push([[scrim.playerDiscordIds[0], scrim.playerDiscordIds[1]], [scrim.playerDiscordIds[2], scrim.playerDiscordIds[3]]]);
                        scrim.gameOrder.push([[scrim.playerDiscordIds[0], scrim.playerDiscordIds[2]], [scrim.playerDiscordIds[1], scrim.playerDiscordIds[3]]]);
                        scrim.gameOrder.push([[scrim.playerDiscordIds[0], scrim.playerDiscordIds[3]], [scrim.playerDiscordIds[2], scrim.playerDiscordIds[1]]]);
                        break;
                    }
                    case Mode_1.Mode.STANDARD: {
                        // first game is easy
                        scrim.gameOrder.push([
                            [scrim.playerDiscordIds[0], scrim.playerDiscordIds[1], scrim.playerDiscordIds[2]],
                            [scrim.playerDiscordIds[3], scrim.playerDiscordIds[4], scrim.playerDiscordIds[5]]
                        ]);
                        // Next 3 games are randomly picked from 3 separate potential combinations
                        // Stats team requested it work like this to give us the best possible array of matchups
                        const indicies = [[0, 1], [0, 2], [1, 2]]; // teams are always these pairs with 1 random from the last 3 players in the list
                        while (indicies.length) {
                            const teamIndicies = indicies.shift();
                            const team1 = [...teamIndicies.map(e => scrim.playerDiscordIds[e]), scrim.playerDiscordIds[Math.floor(Math.random() * 3) + 3]];
                            const team2 = scrim.playerDiscordIds.filter(e => !team1.includes(e));
                            scrim.gameOrder.push([team1, team2]);
                        }
                        break;
                    }
                }
            }
            return true;
        };
        this.getTeamBlue = async (scrim) => {
            return Promise.all((scrim.teams[0] || []).map(e => this.playerService.getPlayerByDiscordId(e)));
        };
        this.getTeamOrange = async (scrim) => {
            return Promise.all((scrim.teams[1] || []).map(e => this.playerService.getPlayerByDiscordId(e)));
        };
        this.getNumGamesString = async (scrim) => {
            return `${scrim.scrimType === ScrimType_1.ScrimType.ROUND_ROBIN ? "Series of" : "Best of"} ${scrim.numGames}`;
        };
        this.setNumGamesIfLegal = async (scrim, num) => {
            // Type validations
            switch (scrim.scrimType) {
                case ScrimType_1.ScrimType.BEST_OF:
                    if (scrim.isCasual &&
                        num % 2 === 1) {
                        break;
                    }
                    else if ([5, 7].includes(num)) {
                        break;
                    }
                    return false;
                case ScrimType_1.ScrimType.ROUND_ROBIN:
                    if (scrim.mode === Mode_1.Mode.DOUBLES &&
                        num === 3) {
                        break;
                    }
                    if (scrim.mode === Mode_1.Mode.STANDARD &&
                        num === 4) {
                        break;
                    }
                    return false;
            }
            scrim.isDirty = true;
            scrim.numGames = num;
            return true;
        };
        this.setIsCasualIfLegal = async (scrim, bool) => {
            // Set the boolean first because later validations require it
            scrim.isDirty = true;
            scrim.isCasual = bool;
            // Competitive validations
            if (!bool) {
                // Force ROUND_ROBIN if comp Best Ofs are not allowed
                if (!(await this.scrimManagerService.getBestOfToggle())) {
                    await this.setTypeAndNumGamesIfLegal(scrim, ScrimType_1.ScrimType.ROUND_ROBIN);
                }
                // Force doubles and numGames if Mode is SOLOS and numGames isn't legal
                if (scrim.mode === Mode_1.Mode.SOLO) {
                    await this.setModeAndNumGamesIfLegal(scrim, Mode_1.Mode.DOUBLES);
                }
                // Force correct number of games
                if (scrim.scrimType === ScrimType_1.ScrimType.BEST_OF &&
                    ![5, 7].includes(scrim.numGames)) {
                    await this.setNumGamesIfLegal(scrim, 5);
                }
            }
            // Set the league if this isn't hosted
            if (!scrim.isHostedByAuthor) {
                await this.resetLeague(scrim);
            }
            return true;
        };
        this.setTypeAndNumGamesIfLegal = async (scrim, scrimType) => {
            // Type validations
            switch (scrimType) {
                case ScrimType_1.ScrimType.BEST_OF:
                    // Force casual if this is Best Of and off-season
                    if (!(await this.scrimManagerService.getBestOfToggle())) {
                        await this.setIsCasualIfLegal(scrim, true);
                    }
                    break;
                case ScrimType_1.ScrimType.ROUND_ROBIN:
                    // Force doubles if this is Round Robin and Solos
                    if (scrim.mode === Mode_1.Mode.SOLO) {
                        await this.setModeAndNumGamesIfLegal(scrim, Mode_1.Mode.DOUBLES);
                    }
                    break;
            }
            scrim.isDirty = true;
            scrim.scrimType = scrimType;
            switch (scrim.scrimType) {
                // If this is Best Of, and we have an even amount of games, 
                // or this is competitive and we have a non-Bo5/Bo7,
                // set numGames to 5.
                case ScrimType_1.ScrimType.BEST_OF:
                    if (scrim.numGames % 2 !== 1 ||
                        (!scrim.isCasual && ![5, 7].includes(scrim.numGames))) {
                        return await this.setNumGamesIfLegal(scrim, 5);
                    }
                    return false;
                // If this is round robin, ensure numGames is 3 or 4
                case ScrimType_1.ScrimType.ROUND_ROBIN:
                    if (scrim.mode === Mode_1.Mode.DOUBLES) {
                        return await this.setNumGamesIfLegal(scrim, 3);
                    }
                    else if (scrim.mode === Mode_1.Mode.STANDARD) {
                        return await this.setNumGamesIfLegal(scrim, 4);
                    }
                    else {
                        return false;
                    }
                default:
                    return false;
            }
        };
        this.setModeAndNumGamesIfLegal = async (scrim, mode) => {
            // Force Casual and Best Of if Mode is SOLOS
            if (mode === Mode_1.Mode.SOLO) {
                await this.setIsCasualIfLegal(scrim, true);
                await this.setTypeAndNumGamesIfLegal(scrim, ScrimType_1.ScrimType.BEST_OF);
            }
            scrim.isDirty = true;
            scrim.mode = mode;
            // ScrimType validations
            switch (scrim.scrimType) {
                case ScrimType_1.ScrimType.ROUND_ROBIN:
                    if (mode === Mode_1.Mode.DOUBLES) {
                        await this.setNumGamesIfLegal(scrim, 3);
                    }
                    if (mode === Mode_1.Mode.STANDARD) {
                        await this.setNumGamesIfLegal(scrim, 4);
                    }
                    break;
                case ScrimType_1.ScrimType.BEST_OF:
                    if (!scrim.isCasual &&
                        ![5, 7].includes(scrim.numGames)) {
                        await this.setNumGamesIfLegal(scrim, 5);
                    }
                    break;
            }
            return true;
        };
        this.setIsHostedIfLegal = async (scrim, bool) => {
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
        };
        this.setHost = async (scrim, player) => {
            if (scrim.hostDiscordId === player.discordId) {
                return false;
            }
            scrim.isDirty = true;
            scrim.hostDiscordId = player.discordId;
            return true;
        };
        this.setRandomHostIfNeeded = async (scrim) => {
            if (scrim.isHostedByAuthor ||
                scrim.playerDiscordIds.includes(scrim.hostDiscordId)) {
                return false;
            }
            const randomPlayer = await this.playerService.getPlayerByDiscordId(scrim.playerDiscordIds[Math.floor(Math.random() * scrim.playerDiscordIds.length)]);
            return await this.setHost(scrim, randomPlayer);
        };
        this.resetLeague = async (scrim) => {
            if (scrim.isCasual) {
                scrim.league = League_1.League.UNKNOWN;
            }
            else {
                const host = await this.getHost(scrim);
                scrim.league = host.league;
            }
            scrim.isDirty = true;
            return true;
        };
        this.setLeagueIfLegal = async (scrim, league) => {
            if (scrim.league === league) {
                return false;
            }
            if (!scrim.isHostedByAuthor || scrim.isCasual) {
                return false;
            }
            scrim.isDirty = true;
            scrim.league = league;
            return true;
        };
        this.getNumSpots = async (scrim) => {
            return (0, Mode_1.modeToInt)(scrim.mode) * 2;
        };
        this.setDevMode = async (scrim) => {
            scrim.isDirty = true;
            scrim.isCasual = false;
            scrim.numGames = 3;
            scrim.mode = Mode_1.Mode.SOLO;
            scrim.scrimType = ScrimType_1.ScrimType.BEST_OF;
            scrim.isHostedByAuthor = false;
            return true;
        };
        this.generateLobbyInfo = async (scrim) => {
            scrim.lobbyName = "mle";
            scrim.lobbyPass = this.pGen.get(scrim.id);
            return true;
        };
        this.getSpotsRemaining = async (scrim) => {
            return await this.getNumSpots(scrim) - scrim.playerDiscordIds.length;
        };
        this.setExpectedReplayCount = async (scrim, num) => {
            scrim.expectedReplayCount = num;
            return true;
        };
        this.setSubmitter = async (scrim, player) => {
            scrim.submitterDiscordId = player.discordId;
            return true;
        };
        this.getSubmitter = async (scrim) => {
            if (!scrim.submitterDiscordId) {
                return;
            }
            return await this.playerService.getPlayerByDiscordId(scrim.submitterDiscordId);
        };
        this.getNumReplays = async (scrim) => {
            var _a;
            await this.ls.debug(`Expected Count: ${scrim.expectedReplayCount}\nNumber of Games: ${scrim.numGames}`, "getNumReplays");
            return (_a = scrim.expectedReplayCount) !== null && _a !== void 0 ? _a : scrim.numGames;
        };
        this.hasCollectedAllReplays = async (scrim) => {
            const expectedNum = await this.getNumReplays(scrim);
            await this.ls.debug(`Games Collected: ${scrim.replayFilesCollected}\nExpected: ${expectedNum}`, "hasCollectedAllReplays");
            return scrim.replayFilesCollected === expectedNum;
        };
        this.addReplaysCollected = async (scrim, count) => {
            scrim.replayFilesCollected += count;
            return true;
        };
        this.pushReplayUploadResponses = async (scrim, responses) => {
            scrim.replayUploadResponses = responses;
            return true;
        };
        this.getReplayUploadResponses = async (scrim) => {
            return scrim.replayUploadResponses;
        };
        this.hasUploadedAllReplays = async (scrim) => {
            return scrim.replayUploadResponses.length === await this.getNumReplays(scrim);
        };
        this.pushReplayDownloadResponses = async (scrim, responses) => {
            scrim.replayDownloadResponses = responses;
            return true;
        };
        this.getReplayDownloadResponses = async (scrim) => {
            return scrim.replayDownloadResponses;
        };
        this.hasDownloadedAllReplays = async (scrim) => {
            var _a;
            return ((_a = scrim.expectedReplayCount) !== null && _a !== void 0 ? _a : scrim.numGames) === scrim.replayDownloadResponses.length;
        };
        this.setSeriesReplays = async (scrim, replays) => {
            scrim.seriesReplays = replays;
            return true;
        };
        this.getSeriesReplays = async (scrim) => {
            try {
                return scrim.seriesReplays.sort((a, b) => (+new Date(a.played)) - (+new Date(b.played)));
            }
            catch (_a) {
                return scrim.seriesReplays;
            }
        };
        this.setResetReplaysReason = async (scrim, reason) => {
            scrim.resetReplaysReason = reason;
            return true;
        };
        this.resetReplays = async (scrim) => {
            await this.ls.debug("Resetting scrim replays.", scrim.state);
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
        };
        this.setReplaysVerified = async (scrim, bool = true) => {
            if (scrim.replaysVerified === bool) {
                return false;
            }
            scrim.replaysVerified = bool;
            return true;
        };
        this.getCollected = async (scrim) => {
            return Promise.all(scrim.collected.map(async (collected) => {
                const col = {};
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
                    const channel = this.discordClient.channels.cache.get(collected.collectedMessageChannelId);
                    col.message = await channel.messages.fetch(collected.collectedMessageId);
                }
                return col;
            }));
        };
        this.pushCollected = async (scrim, reaction, user, message) => {
            const col = {};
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
        };
        this.clearCollected = async (scrim) => {
            scrim.collected.length = 0;
            return true;
        };
        this.setBaseScrimPoints = async (scrim) => {
            switch (scrim.scrimType) {
                case ScrimType_1.ScrimType.BEST_OF:
                    scrim.baseScrimPoints = 5;
                    break;
                case ScrimType_1.ScrimType.ROUND_ROBIN:
                    scrim.baseScrimPoints = 6;
                    break;
                default:
                    scrim.baseScrimPoints = 0;
                    break;
            }
            return true;
        };
        this.setSetupMessage = async (scrim, message) => {
            scrim.setupMessageChannelId = message.channel.id;
            scrim.setupMessageId = message.id;
            scrim.messageIds.push(message.id);
            return true;
        };
        this.getSetupMessage = async (scrim) => {
            const channel = this.discordClient.channels.cache.get(scrim.setupMessageChannelId);
            try {
                return await (channel === null || channel === void 0 ? void 0 : channel.messages.fetch(scrim.setupMessageId));
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, "Failed to getSetupMessage");
                return undefined;
            }
        };
        this.setQueueMessage = async (scrim, message) => {
            scrim.queueMessageChannelId = message.channel.id;
            scrim.queueMessageId = message.id;
            scrim.messageIds.push(message.id);
            return true;
        };
        this.getQueueMessage = async (scrim) => {
            const channel = this.discordClient.channels.cache.get(scrim.queueMessageChannelId);
            try {
                return await (channel === null || channel === void 0 ? void 0 : channel.messages.fetch(scrim.queueMessageId));
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, "Failed to getQueueMessage");
                return undefined;
            }
        };
        this.setPingsMessage = async (scrim, message) => {
            scrim.pingsMessageChannelId = message.channel.id;
            scrim.pingsMessageId = message.id;
            scrim.messageIds.push(message.id);
            return true;
        };
        this.getPingsMessage = async (scrim) => {
            if (!scrim.pingsMessageChannelId || !scrim.pingsMessageId) {
                return;
            }
            const channel = this.discordClient.channels.cache.get(scrim.pingsMessageChannelId);
            try {
                return await (channel === null || channel === void 0 ? void 0 : channel.messages.fetch(scrim.pingsMessageId));
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, "Failed to getPingsMessage");
                return undefined;
            }
        };
        this.clearPingsMessage = async (scrim) => {
            scrim.messageIds = scrim.messageIds.filter(e => e !== scrim.pingsMessageId);
            delete scrim.pingsMessageId;
            delete scrim.pingsMessageChannelId;
            return true;
        };
        this.setPendingMessage = async (scrim, message) => {
            scrim.pendingMessageChannelId = message.channel.id;
            scrim.pendingMessageId = message.id;
            scrim.messageIds.push(message.id);
            return true;
        };
        this.getPendingMessage = async (scrim) => {
            const channel = this.discordClient.channels.cache.get(scrim.pendingMessageChannelId);
            try {
                return await (channel === null || channel === void 0 ? void 0 : channel.messages.fetch(scrim.pendingMessageId));
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, "Failed to getPendingMessage");
                return undefined;
            }
        };
        this.setReplayMessage = async (scrim, message) => {
            scrim.replayMessageId = message.channel.id;
            scrim.replayMessageChannelId = message.id;
            scrim.messageIds.push(message.id);
            return true;
        };
        this.getReplayMessage = async (scrim) => {
            if (!scrim.replayMessageChannelId || !scrim.replayMessageId) {
                await this.ls.debug("Unable to find a messageChannelId or a messageId!", "getReplayMessage");
                return;
            }
            const channel = this.discordClient.channels.cache.get(scrim.replayMessageChannelId);
            try {
                return await (channel === null || channel === void 0 ? void 0 : channel.messages.fetch(scrim.replayMessageId));
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, "Failed to getReplayMessage");
                return undefined;
            }
        };
        this.setReplayErrorMessage = async (scrim, message) => {
            scrim.replayErrorMessageId = message.channel.id;
            scrim.replayErrorMessageChannelId = message.id;
            scrim.messageIds.push(message.id);
            return true;
        };
        this.getReplayErrorMessage = async (scrim) => {
            const channel = this.discordClient.channels.cache.get(scrim.replayErrorMessageChannelId);
            try {
                return await (channel === null || channel === void 0 ? void 0 : channel.messages.fetch(scrim.replayErrorMessageId));
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, "Failed to getReplayErrorMessage");
                return undefined;
            }
        };
        this.pGen = new PasswordGenerator();
    }
    async getExpectedReplayTeams(scrim) {
        const replayTeams = [];
        switch (scrim.scrimType) {
            case ScrimType_1.ScrimType.BEST_OF: {
                const replayTeam = {
                    blue: await this.getTeamBlue(scrim),
                    orange: await this.getTeamOrange(scrim)
                };
                for (let i = 0; i < scrim.replayFilesCollected; i++) {
                    replayTeams.push(replayTeam);
                }
                break;
            }
            case ScrimType_1.ScrimType.ROUND_ROBIN: {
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
    async getPlayerRecords(scrim) {
        const players = await this.getPlayers(scrim);
        const sprArray = players.map(e => new SeriesPlayerRecord(e));
        for (const sr of scrim.seriesReplays) {
            if (!sr.playerCoreStatsArray) {
                throw new Error("Expected playerCoreStatsArray not found.");
            }
            for (let i = 0; i < sprArray.length; i++) {
                const pcs = sr.playerCoreStatsArray.find(e => e.player === sprArray[i].player.id);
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
    async getReplayTeams(scrim) {
        const replayTeams = [];
        for (const sr of scrim.seriesReplays) {
            if (!sr.playerCoreStatsArray) {
                throw new Error("Expected PlayerCoreStatsArray not found!");
            }
            const replayTeam = {
                blue: [],
                orange: []
            };
            for (const pcs of sr.playerCoreStatsArray) {
                // For some reason, pcs.player is just a number, but the IDE thinks it's a Player?
                // No idea why that's happening, probably has to do with the redis serialization issues.
                // as unknown as number works here
                const pcsPlayer = await this.playerService.getPlayerById(pcs.player);
                switch (pcs.color) {
                    case Color_1.Color.BLUE:
                        replayTeam.blue.push(pcsPlayer);
                        break;
                    case Color_1.Color.ORANGE:
                        replayTeam.orange.push(pcsPlayer);
                        break;
                }
            }
            replayTeams.push(replayTeam);
        }
        return replayTeams;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimManagerService),
    __metadata("design:type", Object)
], ScrimInternalService.prototype, "scrimManagerService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_js_1.Client)
], ScrimInternalService.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeasonService),
    __metadata("design:type", Object)
], ScrimInternalService.prototype, "seasonService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], ScrimInternalService.prototype, "playerService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeriesReplayService),
    __metadata("design:type", Object)
], ScrimInternalService.prototype, "seriesReplayService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ScrimInternalService.prototype, "ls", void 0);
ScrimInternalService = __decorate([
    (0, inversify_1.injectable)()
], ScrimInternalService);
exports.ScrimInternalService = ScrimInternalService;
class PasswordGenerator {
    constructor() {
        const tempSet = new Set();
        while (tempSet.size < 1000) {
            tempSet.add(Math.floor(Math.random() * 90000) + 10000);
        }
        this.availablePasswords = [...tempSet];
    }
    get(scrimId) {
        return this.availablePasswords[scrimId % this.availablePasswords.length].toString();
    }
}
class SeriesPlayerRecord {
    constructor(player) {
        this.goals = 0;
        this.assists = 0;
        this.saves = 0;
        this.shots = 0;
        this.games = 0;
        this.wins = 0;
        this.losses = 0;
        this.mvpr = () => ((this.goals + (this.assists * 0.75) + (this.saves * 0.6) + (this.shots / 3)) / this.games).toFixed(3).padStart(6, " ");
        this.player = player;
    }
}
exports.SeriesPlayerRecord = SeriesPlayerRecord;
