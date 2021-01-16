import { injectable } from "inversify";
import { Player } from "../../models/db/Player/Player.type";
import { Scrim } from "../../models/internal/Scrim/Scrim";

export interface IScrimManagerService { 
    saveScrim(scrim: Scrim): Promise<boolean>;

    purgeScrim(scrim: Scrim): Promise<boolean>;

    isPlayerQueued(player: Player): Promise<boolean>;
}

@injectable()
export class ScrimManagerService implements IScrimManagerService {
    /**
     * Returns true if the scrim was successfully saved.
     * @param scrim 
     */
    async saveScrim(scrim: Scrim): Promise<boolean> {
        console.log(`This scrim has been saved:\n${JSON.stringify(scrim)}`);
        return true;
    } 
    /**
     * Returns true if the scrim was successfully purged.
     * @param scrim 
     */
    async purgeScrim(scrim: Scrim): Promise<boolean> { 
        console.log(`This scrim has been purged:\n${JSON.stringify(scrim)}`);
        return true;
    }

    /**
     * Returns true if the player is already queued in any scrim.
     */
    async isPlayerQueued(player: Player): Promise<boolean> { 
        console.log(`You checked to see if ${player.name} is already queued.`);
        return false;
    }
}