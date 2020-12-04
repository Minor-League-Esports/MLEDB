import { Player } from "../Player/Player.type";

export class ScrimQueuePrefsInput {
    teammates: Array<Player>;

    doubles: boolean;
    standard: boolean;

    bestOf: boolean;
    fourmans: boolean;

    playUp: boolean;
    playDown: boolean;
}