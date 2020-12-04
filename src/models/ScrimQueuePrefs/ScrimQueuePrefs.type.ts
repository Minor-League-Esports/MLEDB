import { Player } from "../Player/Player.type";
import { ScrimQueuePrefsInput } from "./ScrimQueuePrefs.inputs";

export class ScrimQueuePrefs {
    constructor(input: ScrimQueuePrefsInput) {
        /*
            Assign all values from your ScrimQueuePrefsInput here
        */
        Object.assign(this, input);
    }

    teammates: Array<Player>;

    doubles: boolean;
    standard: boolean;

    bestOf: boolean;
    fourmans: boolean;

    playUp: boolean;
    playDown: boolean;
}