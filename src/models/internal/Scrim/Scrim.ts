import {ScrimType} from "./ScrimType";
import {ScrimState} from "./ScrimState";
import {Player} from "../../db/Player/Player.type";
import {Mode} from "../../db/Enums/Mode";
import {Snowflake} from "discord.js";

export class Scrim {
    constructor(player: Player) {
        // TODO: Would be neat if each player could pick their own personal default settings
        // Maybe they could be saved to the Player model
        // Redis would work?
        this.scrimType = ScrimType.CASUAL;
        this.numGames = 5;
        this.mode = Mode.DOUBLES;
        this.authorDiscordId = player.discordId;
        this.playerDiscordIds = [player.discordId];
        this.messageIds = [];
        this.lastReactor = player.discordId;
        this.teams = [];
    }

    isDirty = false;

    state: ScrimState;
    scrimType: ScrimType;
    numGames: number;
    mode: Mode;
    authorDiscordId: Snowflake;
    playerDiscordIds: Array<Snowflake>;
    messageIds: Array<Snowflake>;
    lastReactor?: Snowflake;

    createdTime: string;

    cancel: string;
    confirmSettings?: boolean;
    collectPingsFrom?: Snowflake;

    teams: Array<Array<Snowflake>>;

    lobbyName: string;
    lobbyPass: string;

    setupMessageId: Snowflake;
    setupMessageChannelId: Snowflake;

    queueMessageId: Snowflake;
    queueMessageChannelId: Snowflake;

    lobbyMessageId: Snowflake;
    lobbyMessageChannelId: Snowflake;

    pendingMessageId: Snowflake;
    pendingMessageChannelId: Snowflake;
}