import {injectable} from "inversify";
import {modeToInt} from "../../models/db/Enums/Mode";
import {Player} from "../../models/db/Player/Player.type";
import {Scrim} from "../../models/internal/Scrim/Scrim";

export interface IScrimQueueService { 
    isPlayerQueued(scrim: Scrim, player: Player): Promise<boolean>;

    isEmpty(scrim: Scrim): Promise<boolean>;

    isFull(scrim: Scrim): Promise<boolean>;

    addPlayer(scrim: Scrim, player: Player): Promise<boolean>;

    removePlayer(scrim: Scrim, player: Player): Promise<boolean>;
}

@injectable()
export class ScrimQueueService implements IScrimQueueService { 
    async isPlayerQueued(scrim: Scrim, player: Player): Promise<boolean> { 
        return !!scrim.players.find(e => e.mleid === player.mleid);
    }

    async isEmpty(scrim: Scrim): Promise<boolean> { 
        return !scrim.players.length;
    }

    async isFull(scrim: Scrim): Promise<boolean> {
        return !(scrim.players.length < (modeToInt(scrim.mode) * 2));
    }

    /**
     * Returns true if the player is added to the queue, and false otherwise.
     * @param scrim 
     * @param player 
     */
    async addPlayer(scrim: Scrim, player: Player): Promise<boolean> {
        if (!(await this.isPlayerQueued(scrim, player)) &&
            !(await this.isFull(scrim))) {
            scrim.players.push(player);
            return true;
        }
        return false;
    }

    /**
     * Returns true if the player is removed from the queue, and false otherwise.
     * @param scrim 
     * @param player 
     */
    async removePlayer(scrim: Scrim, player: Player): Promise<boolean> { 
        if (await this.isPlayerQueued(scrim, player)) {
            scrim.players.splice(scrim.players.indexOf(player), 1);
            return true;
        }
        return false;
    }
}