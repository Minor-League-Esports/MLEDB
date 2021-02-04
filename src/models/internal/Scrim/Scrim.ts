import {ScrimType} from "./ScrimType";
import {ScrimState} from "./ScrimState";
import {Mode} from "../../db/Enums/Mode";
import {Snowflake} from "discord.js";

export class ScrimInternal {
    constructor(playerDiscordId: Snowflake) {
        this.authorDiscordId = playerDiscordId;
        this.playerDiscordIds = [playerDiscordId];
        this.lastReactor = playerDiscordId;
    }

    isDirty = false;
    state: ScrimState;
    cancel: string;
    createdTime: string;

    authorDiscordId: Snowflake;
    playerDiscordIds: Array<Snowflake>;
    lastReactor?: Snowflake;
    confirmSettings?: boolean;
    collectPingsFrom?: Snowflake;

    scrimType: ScrimType = ScrimType.CASUAL;
    numGames = 5;
    mode: Mode = Mode.DOUBLES;

    teams: Array<Array<Snowflake>> = [];

    lobbyName: string;
    lobbyPass: string;

    messageIds: Array<Snowflake> = [];

    setupMessageId: Snowflake;
    setupMessageChannelId: Snowflake;

    queueMessageId: Snowflake;
    queueMessageChannelId: Snowflake;

    lobbyMessageId: Snowflake;
    lobbyMessageChannelId: Snowflake;

    pendingMessageId: Snowflake;
    pendingMessageChannelId: Snowflake;
}