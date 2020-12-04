import { League } from "../../models/Enums/League";
import { Player } from "../../models/Player/Player.type";

export interface IQueueService {
    isQueued(player: Player): Promise<boolean>;

    add(league: League, player: Player): Promise<void>;

    remove(player: Player): Promise<void>;
}

export class QueueService implements IQueueService {
    async isQueued(player: Player) {
        return true;
    }

    async add(leauge: League, player: Player) {

    }

    async remove(player: Player) {

    }
}