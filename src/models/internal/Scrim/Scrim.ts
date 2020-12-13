import { ScrimType } from "./ScrimType";
import { ScrimStatus } from "./ScrimStatus";
import { Player } from "../../db/Player/Player.type";
import { Mode } from "../../db/Enums/Mode";

export class Scrim {
    scrimType: ScrimType;
    status: ScrimStatus;
    author: Player;
    mode: Mode;
    players: Array<Player>;
    createdTime: Date;
    numGames: number;
}