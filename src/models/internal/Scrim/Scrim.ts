import {ScrimType} from "../../db/Enums/ScrimType";
import {ScrimState} from "./ScrimState";
import {Mode} from "../../db/Enums/Mode";
import {Emoji, Snowflake} from "discord.js";
import {inject} from "inversify";
import {TYPES} from "../../../services/types";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {Player} from "../../db/Player/Player.type";
import {League} from "../../db/Enums/League";
import {ScrimSettings} from "./ScrimSettings";
import {SeriesReplay} from "../../db/SeriesReplay/SeriesReplay.type";
import {Collected} from "../../../services/Scrim/ScrimInternalService";

export class ScrimInternal {
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    constructor(player: Player, settings?: ScrimSettings) {
        this.league = player.league;
        this.authorDiscordId = player.discordId;
        this.playerDiscordIds = [player.discordId];
        this.lastReactor = player.discordId;

        // "Host" just means the person who will end up creating the lobby.
        // It defaults to the author, and gets reset if the author leaves later.
        // Probably needs a better name.
        this.hostDiscordId = player.discordId;

        // TODO: Captains? Not sure how to get them synchronously
        this.authorCanHost =
            player === player.team.franchiseManager ||
            player === player.team.generalManager ||
            player === player.team.doublesAssistantGeneralManager ||
            player === player.team.standardAssistantGeneralManager;
        
        if (settings) {
            if (Object.prototype.hasOwnProperty.call(settings, "mode")) {this.mode = settings.mode;}
            if (Object.prototype.hasOwnProperty.call(settings, "numGames")) {this.numGames = settings.numGames;}
            if (Object.prototype.hasOwnProperty.call(settings, "scrimType")) { this.scrimType = settings.scrimType; }
            // we only want to apply this setting if hosting is allowed
            // otherwise, the author could host a scrim after losing their permission to host, if the settings remember it that way.
            if (Object.prototype.hasOwnProperty.call(settings, "mode") && this.authorCanHost) {this.isHostedByAuthor = settings.isHosted;}
        }
    }

    isDirty = false;
    state: ScrimState;
    lastState: ScrimState;
    cancel: string;
    createdTime: string;

    league: League;
    authorDiscordId: Snowflake;
    playerDiscordIds: Array<Snowflake>;
    lastReactor?: Snowflake;
    collectConfirmationFrom: Array<Snowflake> = [];
    hasConfirmed: Array<Snowflake> = [];
    collectPingsFrom?: Snowflake;
    collectPingsAsTeam?: boolean;

    scrimType: ScrimType = ScrimType.CASUAL;
    numGames = 5;
    mode: Mode = Mode.DOUBLES;
    authorCanHost: boolean;
    isHostedByAuthor = false;
    hostDiscordId: Snowflake;

    replayFilesCollected = 0;
    replayUploadResponses: Array<string> = [];
    replayDownloadResponses: Array<any> = [];
    seriesReplays: Array<SeriesReplay> = [];
    
    teams: Array<Array<Snowflake>> = []; // used for not round-robin
    gameOrder: Array<[Array<string>, Array<string>]> = []; // used for round robin

    lobbyName: string;
    lobbyPass: string;

    messageIds: Array<Snowflake> = [];

    setupMessageId: Snowflake;
    setupMessageChannelId: Snowflake;

    queueMessageId: Snowflake;
    queueMessageChannelId: Snowflake;

    pingsMessageId?: Snowflake;
    pingsMessageChannelId?: Snowflake;

    lobbyMessageId: Snowflake;
    lobbyMessageChannelId: Snowflake;

    pendingMessageId: Snowflake;
    pendingMessageChannelId: Snowflake;

    replayErrorMessageId: Snowflake;
    replayErrorMessageChannelId: Snowflake;

    collected: Array<RawCollected> = [];
}

export class RawCollected {
    constructor(col: Collected) {
        if (col.emoji) {
            this.collectedReactionEmoji = col.emoji;
        }
        if (col.user) {
            this.collectedUserId = col.user.id;
        }
        if (col.message) {
            this.collectedMessageId = col.message.id;
            this.collectedMessageChannelId = col.message.channel.id;
        }
    }

    collectedReactionEmoji?: Emoji;
    collectedUserId?: Snowflake;
    collectedMessageId?: Snowflake;
    collectedMessageChannelId?: Snowflake;
}