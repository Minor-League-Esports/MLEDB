import { Player } from "../../models/Player/Player.type";
import { ScrimQueuePrefs } from "../../models/ScrimQueuePrefs/ScrimQueuePrefs.type";

export interface IQueueService {
    isQueued(player: Player): Promise<boolean>;

    add(player: Player, prefs: ScrimQueuePrefs): Promise<void>;

    remove(player: Player): Promise<void>;
}

export class QueueService implements IQueueService {
    async isQueued(player: Player) {
        return true; // all players always queued all the time
    }

    async add(player: Player, prefs: ScrimQueuePrefs) {

    }

    async remove(player: Player) {

    }
}