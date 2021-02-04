import {ScrimType} from "./ScrimType";
import {ScrimState} from "./ScrimState";
import {Mode} from "../../db/Enums/Mode";
import {Snowflake} from "discord.js";
import {inject} from "inversify";
import {TYPES} from "../../../services/types";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {Player} from "../../db/Player/Player.type";
import {League} from "../../db/Enums/League";

export class ScrimInternal {
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    constructor(player: Player) {
        this.league = player.league;
        this.authorDiscordId = player.discordId;
        this.playerDiscordIds = [player.discordId];
        this.lastReactor = player.discordId;

        // TODO: pls to halp do smart
        this.authorCanHost =
            [player.team.franchiseManager, player.team.generalManager, ...player.team.captains]
                .includes(player);
    }

    isDirty = false;
    state: ScrimState;
    cancel: string;
    createdTime: string;

    league: League;
    authorDiscordId: Snowflake;
    playerDiscordIds: Array<Snowflake>;
    lastReactor?: Snowflake;
    confirmSettings?: boolean;
    collectPingsFrom?: Snowflake;

    scrimType: ScrimType = ScrimType.CASUAL;
    numGames = 5;
    mode: Mode = Mode.DOUBLES;
    isHosted = false;
    authorCanHost: boolean;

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