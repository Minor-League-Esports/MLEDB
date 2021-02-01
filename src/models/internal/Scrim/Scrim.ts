import {ScrimType} from "./ScrimType";
import {ScrimStatus} from "./ScrimStatus";
import {Player} from "../../db/Player/Player.type";
import {Mode} from "../../db/Enums/Mode";
import {Snowflake} from "discord.js";

export class Scrim {
    constructor(player: Player) {
        // TODO: Would be neat if each player could pick their own personal default settings
        // Maybe they could be saved to the Player model
        this.scrimType = ScrimType.CASUAL;
        this.numGames = 5;
        this.mode = Mode.DOUBLES;
        this.authorDiscordId = player.discordId;
        this.playerDiscordIds = [player.discordId];
        this.messageIds = [];
    }

    status: ScrimStatus;
    scrimType: ScrimType;
    numGames: number;
    mode: Mode;
    authorDiscordId: Snowflake;
    playerDiscordIds: Array<Snowflake>;
    messageIds: Array<Snowflake>;
    createdTime: Date;
    picksTeammates?: Snowflake;
    
    teamBlue: Array<Snowflake>;
    teamOrange: Array<Snowflake>;

    lobbyName: string;
    lobbyPass: string;

    setupMessageId: Snowflake;
    setupMessageChannelId: Snowflake;

    queueMessageId: Snowflake;
    queueMessageChannelId: Snowflake;

    teammatesMessageId?: Snowflake;
    teammatesMessageChannelId?: Snowflake;

    lobbyMessageId: Snowflake;
    lobbyMessageChannelId: Snowflake;

    pendingMessageId: Snowflake;
    pendingMessageChannelId: Snowflake;
}