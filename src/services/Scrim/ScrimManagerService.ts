import {inject, injectable} from "inversify";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {TYPES} from "../types";
import {Redis} from "ioredis";
import {Snowflake} from "discord.js";

export interface IScrimManagerService { 
    getScrim(playerDiscordId: string): Promise<Scrim>;

    saveScrim(scrim: Scrim): Promise<boolean>;

    purgeScrim(scrim: Scrim): Promise<boolean>;

    isQueued(playerDiscordId: Snowflake): Promise<boolean>;
}

@injectable()
export class ScrimManagerService implements IScrimManagerService {
    @inject(TYPES.Redis) redis: Redis;

    getScrim = async (playerDiscordId: string): Promise<Scrim> => { 
        const serializedScrim = await this.redis.get(playerDiscordId);
        if (!serializedScrim) {throw new Error(`${playerDiscordId} scrim not found, verify that an MLEID is queued before getting its scrim.`);}
        const scrim = Object.assign(Scrim, JSON.parse(serializedScrim));
        return scrim;
    }

    /**
     * Returns true if the scrim was successfully saved.
     * @param scrim 
     */
    saveScrim = async (scrim: Scrim): Promise<boolean> => {
        const anyPlayersQueued = await Promise.all(scrim.playerDiscordIds.map(this.isQueued));
        if (anyPlayersQueued.some(p => p)) { return false;}

        const serializedScrim = JSON.stringify(scrim);
        await Promise.all(scrim.playerDiscordIds.map(async e => this.redis.set(e, serializedScrim)));

        console.log(`This scrim has been saved:\n${JSON.stringify(scrim)}`);
        return true;
    } 

    /**
     * Returns true if the scrim was successfully purged.
     * @param scrim 
     */
    purgeScrim = async (scrim: Scrim): Promise<boolean> => {
        await Promise.all(scrim.playerDiscordIds.map(async e => this.redis.del(e)));

        console.log(`This scrim has been purged:\n${JSON.stringify(scrim)}`);
        return true;
    }

    /**
     * Returns true if the player is in any scrim.
     */
    isQueued = async (playerDiscordId: Snowflake): Promise<boolean> => {
        return Boolean(await this.redis.exists(playerDiscordId));
    }
}