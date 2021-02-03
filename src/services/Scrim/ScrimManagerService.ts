import {inject, injectable} from "inversify";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {TYPES} from "../types";
import {Redis} from "ioredis";
import {Snowflake} from "discord.js";

export interface IScrimManagerService { 
    getScrimNum(): Promise<number>;

    saveScrim(scrim: Scrim): Promise<boolean>;

    purgeScrim(scrim: Scrim): Promise<boolean>;

    purgeScrimBySnowflake(snowflake: Snowflake): Promise<boolean>;

    purgeAllScrims(): Promise<void>;

    getScrimBySnowflake(snowflake: Snowflake): Promise<Scrim>;

    isQueued(snowflake: Snowflake): Promise<boolean>;
}

@injectable()
export class ScrimManagerService implements IScrimManagerService {
    @inject(TYPES.Redis) redis: Redis;

    getKey = (snowflake: Snowflake): string => { 
        return `scrim:${snowflake}`;
    }

    getKeys = (scrim: Scrim): Array<string> => { 
        return [
            ...scrim.playerDiscordIds,
            ...scrim.messageIds
        ];
    }

    getScrimNum = async (): Promise<number> => { 
        if (!(await this.redis.exists("scrim:lobbyNum"))) {
            await this.redis.set("scrim:lobbyNum", 0);
        }

        const current = await this.redis.get("scrim:lobbyNum");
        const next = Number(current) + 1;
        await this.redis.set("scrim:lobbyNum", next);
        return next;
    }

    /**
     * Returns true if the scrim was successfully saved.
     * @param scrim 
     */
    saveScrim = async (scrim: Scrim): Promise<boolean> => {
        console.log(`These keys are being saved: ${scrim.state} ${this.getKeys(scrim)}`);

        const serializedScrim = JSON.stringify(scrim);
        await Promise.all(this.getKeys(scrim).map(async e => this.redis.set(this.getKey(e), serializedScrim)));
        return true;
    } 

    /**
     * Returns true if the scrim was successfully purged.
     * @param scrim 
     */
    purgeScrim = async (scrim: Scrim): Promise<boolean> => {
        console.log(`These keys are being purged: ${scrim.state} ${this.getKeys(scrim)}`);

        await Promise.all(this.getKeys(scrim).map(async e => this.redis.del(this.getKey(e))));
        return true;
    }

    purgeScrimBySnowflake = async (snowflake: Snowflake): Promise<boolean> => { 
        if (this.redis.exists(this.getKey(snowflake))) { 
            return Boolean(await this.redis.del(this.getKey(snowflake)));
        }
        return false;
    }

    purgeAllScrims = async (): Promise<void> => {
        await this.redis.flushdb();
    }

    getScrimBySnowflake = async (snowflake: string): Promise<Scrim> => {
        console.log(`This key is being fetched: ${this.getKey(snowflake)}`);

        const serializedScrim = await this.redis.get(this.getKey(snowflake));
        if (!serializedScrim) {throw new Error(`${snowflake} scrim not found.`);}
        const scrim = JSON.parse(serializedScrim) as Scrim;
        return scrim;
    }

    /**
     * Returns true if the if the provided snowflake is a playerId or messageId on any scrim.
     */
    isQueued = async (snowflake: Snowflake): Promise<boolean> => {
        return Boolean(await this.redis.exists(this.getKey(snowflake)));
    }
}