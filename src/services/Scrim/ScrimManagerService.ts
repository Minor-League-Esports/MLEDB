import {inject, injectable} from "inversify";
import {Player} from "../../models/db/Player/Player.type";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {TYPES} from "../types";
import {Redis} from "ioredis";

export interface IScrimManagerService { 
    getScrim(mleid: string): Promise<Scrim | undefined>;

    saveScrim(scrim: Scrim): Promise<boolean>;

    purgeScrim(scrim: Scrim): Promise<boolean>;

    isPlayerQueued(player: Player, scrim?: Scrim): Promise<boolean>;
}

@injectable()
export class ScrimManagerService implements IScrimManagerService {
    @inject(TYPES.Redis) redis: Redis;

    getScrim = async (mleid: string): Promise<Scrim | undefined> => { 
        const serializedScrim = await this.redis.get(mleid);
        return serializedScrim ? JSON.parse(serializedScrim) : undefined;
    }

    /**
     * Returns true if the scrim was successfully saved.
     * @param scrim 
     */
    saveScrim = async (scrim: Scrim): Promise<boolean> => {
        const anyPlayersQueued = await Promise.all(scrim.players.map(this.isPlayerQueued));
        if (anyPlayersQueued.some(p => p)) { return false;}

        const serializedScrim = JSON.stringify(scrim);
        await Promise.all(scrim.players.map(async p => this.redis.set(p.mleid.toString(), serializedScrim)));

        console.log(`This scrim has been saved:\n${JSON.stringify(scrim)}`);
        return true;
    } 

    /**
     * Returns true if the scrim was successfully purged.
     * @param scrim 
     */
    purgeScrim = async (scrim: Scrim): Promise<boolean> => {
        await Promise.all(scrim.players.map(async p => this.redis.del(p.mleid.toString())));

        console.log(`This scrim has been purged:\n${JSON.stringify(scrim)}`);
        return true;
    }

    /**
     * Returns true if the player is in any scrim.
     */
    isPlayerQueued = async (player: Player): Promise<boolean> => {
        return Boolean(await this.redis.exists(player.mleid.toString()));
    }
}