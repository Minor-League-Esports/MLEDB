import {ScrimType} from "../../db/Enums/ScrimType";
import {ScrimState} from "./ScrimState";
import {Mode} from "../../db/Enums/Mode";
import {Emoji, Message, Snowflake, User} from "discord.js";
import {inject} from "inversify";
import {TYPES} from "../../../services/types";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {Player} from "../../db/Player/Player.type";
import {League} from "../../db/Enums/League";
import {ScrimSettings} from "./ScrimSettings";
import {SeriesReplay} from "../../db/SeriesReplay/SeriesReplay.type";
import {BallchasingApiResponse} from "../BallchasingApiResponse/BallchasingApiResponse";
import {BallchasingUploadResponse} from "../../../services/Ballchasing/BallchasingService";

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
            if (Object.prototype.hasOwnProperty.call(settings, "scrimType")) {this.scrimType = settings.scrimType;}
            if (Object.prototype.hasOwnProperty.call(settings, "isCasual")) {this.isCasual = settings.isCasual;}
            if (Object.prototype.hasOwnProperty.call(settings, "numGames")) {this.numGames = settings.numGames;}
            if (Object.prototype.hasOwnProperty.call(settings, "mode")) {this.mode = settings.mode;}
            // we only want to apply this setting if hosting is allowed
            // otherwise, the author could host a scrim after losing their permission to host, if the settings remember it that way.
            if (Object.prototype.hasOwnProperty.call(settings, "isHosted") && this.authorCanHost) {this.isHostedByAuthor = settings.isHosted;}
        } else {
            this.mode = Mode.DOUBLES;
        }
    }

    isDirty = false;
    state: ScrimState;
    lastState: ScrimState;
    cancelReason: string;
    createdTime: Date;

    league: League;
    authorDiscordId: Snowflake;
    playerDiscordIds: Array<Snowflake>;
    lastReactor?: Snowflake;
    collectConfirmationFrom: Array<Snowflake> = [];
    hasConfirmed: Array<Snowflake> = [];
    collectPingsFrom?: Snowflake;
    collectPingsAsTeam?: boolean;

    scrimType: ScrimType = ScrimType.BEST_OF;
    isCasual = true;
    numGames = 5;
    mode: Mode = Mode.DOUBLES;
    authorCanHost: boolean;
    isHostedByAuthor = false;
    hostDiscordId: Snowflake;

    submitterDiscordId?: Snowflake;
    expectedReplayCount?: number;
    replayFilesCollected = 0;
    replayUploadResponses: Array<BallchasingUploadResponse> = [];
    replayDownloadResponses: Array<BallchasingApiResponse> = [];
    seriesReplays: Array<SeriesReplay> = [];
    replaysVerified = false;
    resetReplaysReason?: string;
    
    teams: Array<Array<Snowflake>> = []; // used for not round-robin
    gameOrder: Array<[Array<Snowflake>, Array<Snowflake>]> = []; // used for round robin

    lobbyName: string;
    lobbyPass: string;

    messageIds: Array<Snowflake> = [];

    setupMessageId: Snowflake;
    setupMessageChannelId: Snowflake;

    queueMessageId: Snowflake;
    queueMessageChannelId: Snowflake;

    pingsMessageId?: Snowflake;
    pingsMessageChannelId?: Snowflake;

    pendingMessageId: Snowflake;
    pendingMessageChannelId: Snowflake;

    replayMessageId?: Snowflake;
    replayMessageChannelId?: Snowflake;

    replayErrorMessageId: Snowflake;
    replayErrorMessageChannelId: Snowflake;

    collected: Array<RawCollected> = [];
}

export abstract class RawCollected {
    collectedReactionEmoji?: Emoji;
    collectedUserId?: Snowflake;
    collectedMessageId?: Snowflake;
    collectedMessageChannelId?: Snowflake;
}

export abstract class Collected {
    emoji?: Emoji;
    user?: User;
    message?: Message;
}