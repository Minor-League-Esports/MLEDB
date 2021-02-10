import {ScrimType} from "./ScrimType";
import {ScrimState} from "./ScrimState";
import {Mode} from "../../db/Enums/Mode";
import {Snowflake} from "discord.js";
import {inject} from "inversify";
import {TYPES} from "../../../services/types";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {Player} from "../../db/Player/Player.type";
import {League} from "../../db/Enums/League";
import {ScrimSettings} from "./ScrimSettings";

export class ScrimInternal {
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    constructor(player: Player, settings?: ScrimSettings) {
        this.league = player.league;
        this.authorDiscordId = player.discordId;
        this.playerDiscordIds = [player.discordId];
        this.lastReactor = player.discordId;

        // TODO: pls to halp do smart
        this.authorCanHost = [
            player.team.franchiseManager,
            player.team.generalManager,
            player.team.standardAssistantGeneralManager,
            player.team.doublesAssistantGeneralManager,
            ...player.team.captains
        ].includes(player);
        
        if (settings) {
            if (Object.prototype.hasOwnProperty.call(settings, "mode")) {this.mode = settings.mode;}
            if (Object.prototype.hasOwnProperty.call(settings, "numGames")) {this.numGames = settings.numGames;}
            if (Object.prototype.hasOwnProperty.call(settings, "scrimType")) { this.scrimType = settings.scrimType; }
            // we only want to apply this setting if hosting is allowed
            // otherwise, the author could host a scrim after losing their permission to host, if the settings remember it that way.
            if (Object.prototype.hasOwnProperty.call(settings, "mode") && this.authorCanHost) {this.isHosted = settings.isHosted;}
        }
    }

    isDirty = false;
    state: ScrimState;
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
    isHosted = false;

    replayFilesCollected = 0;
    ballchasingResponses: Array<string> = [];
    // TODO: These aren't unknown, they're something specific that is currently unknown
    replaysRequested = 0;
    replayDatas: Array<any> = [];

    
    teams: Array<Array<Snowflake>> = []; // only used for competitive
    gameOrder: Array<[Array<string>, Array<string>]> = []; // game num, team1, team2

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
}