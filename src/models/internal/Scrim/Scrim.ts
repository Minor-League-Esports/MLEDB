import {ScrimType} from "./ScrimType";
import {ScrimStatus} from "./ScrimStatus";
import {Player} from "../../db/Player/Player.type";
import {Mode} from "../../db/Enums/Mode";
import {Snowflake} from "discord.js";

export class Scrim {
    constructor(player: Player) {
        // TODO: Would be neat if each player could pick their own personal default settings
        this.scrimType = ScrimType.CASUAL;
        this.authorDiscordId = player.discordId;
        this.mode = Mode.DOUBLES;
        this.playerDiscordIds = [player.discordId];
        this.numGames = 5;
    }

    scrimType: ScrimType;
    authorDiscordId: Snowflake;
    mode: Mode;
    playerDiscordIds: Array<Snowflake>;
    numGames: number;
    status: ScrimStatus;
    createdTime: Date;
    
    teamBlue: Array<Snowflake>;
    teamOrange: Array<Snowflake>;

    lobbyName: string;
    lobbyPass: string;

    setupMessageId: Snowflake;
    setupMessageChannelId: Snowflake;

    queueMessageId: Snowflake;
    queueMessageChannelId: Snowflake;

    teammatesMessageId: Snowflake;
    teammatesMessageChannelId: Snowflake;

    lobbyMessageId: Snowflake;
    lobbyMessageChannelId: Snowflake;

    pendingMessageId: Snowflake;
    pendingMessageChannelId: Snowflake;
}