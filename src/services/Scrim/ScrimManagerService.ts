import {inject, injectable} from "inversify";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {TYPES} from "../types";
import {Redis} from "ioredis";
import {Snowflake} from "discord.js";
import {ScrimSettings} from "../../models/internal/Scrim/ScrimSettings";

class PasswordGenerator {
    private availablePasswords: Array<number>;

    constructor() {
        const tempSet = new Set<number>();
        while (tempSet.size < 1000) {
            tempSet.add(Math.floor(Math.random() * 90000) + 10000);
        }
        this.availablePasswords = [...tempSet];
    }


    getPassword(scrimId: number): string {
        return this.availablePasswords[scrimId % this.availablePasswords.length].toString();
    }
}

export interface IScrimManagerService { 
    /**
     * Get a random password for a scrim.
     */
    getPassword(): Promise<string>;

    /**
     * Saves a serialized scrim onto multiple snowflakes as keys.
     * Returns true if the scrim was successfully saved.
     * @param scrim
     */
    saveScrim(scrim: ScrimInternal): Promise<boolean>;

    /**
    * Delete all copies of a scrim.
    * Returns true if the scrim was successfully purged.
    * @param scrim
    */
    purgeScrim(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Delete only one copy of a scrim.
     * @param snowflake 
     */
    purgeScrimBySnowflake(snowflake: Snowflake): Promise<boolean>;

    /**
     * Wipes redis completely.
     * Also resets the scrimId counter.
     */
    purgeAllScrims(): Promise<void>;

    /**
     * Get a scrim by any one of its snowflakes.
     * @param snowflake 
     */
    getScrimBySnowflake(snowflake: Snowflake): Promise<ScrimInternal>;

    /**
     * Returns true if the snowflake is tied to any scrim.
     * @param snowflake 
     */
    isQueued(snowflake: Snowflake): Promise<boolean>;

    /**
     * Save the settings a player used so we can reload them next time they queue.
     * @param scrim
     */
    saveScrimSettings(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Return the last settings a player used, or undefined if not found.
     * @param playerId 
     */
    getScrimSettings(playerId: Snowflake): Promise<ScrimSettings | undefined>;
}

@injectable()
export class ScrimManagerService implements IScrimManagerService {
    @inject(TYPES.Redis) redis: Redis;

    getScrimNum = async (): Promise<number> => {
        if (!(await this.redis.exists("scrim:lobbyNum"))) {
            await this.redis.set("scrim:lobbyNum", 0);
        }

        const current = await this.redis.get("scrim:lobbyNum");
        const next = Number(current) + 1;
        await this.redis.set("scrim:lobbyNum", next);
        return next;
    }

    passwordGenerator = new PasswordGenerator();
    
    getPassword = async (): Promise<string> => {
        return this.passwordGenerator.getPassword(await this.getScrimNum());
    }

    getKey = (snowflake: Snowflake): string => { 
        return `scrim:${snowflake}`;
    }

    getKeys = (scrim: ScrimInternal): Array<string> => { 
        // Sets automatically filter out duplicates upon construction
        return [...new Set([
            scrim.authorDiscordId,
            ...scrim.playerDiscordIds,
            ...scrim.messageIds
        ])];
    }

    getSettingsKey = (playerId: Snowflake): string => { 
        return `scrimsettings:${playerId}`;
    }
    
    saveScrim = async (scrim: ScrimInternal): Promise<boolean> => {
        console.log(`These keys are being saved: ${scrim.state} ${this.getKeys(scrim)}`);
        console.log(`This scrim is being saved: \n${JSON.stringify(scrim, null, 2)}`);

        const serializedScrim = JSON.stringify(scrim);
        await Promise.all(this.getKeys(scrim).map(async e => this.redis.set(this.getKey(e), serializedScrim)));
        return true;
    } 

    purgeScrim = async (scrim: ScrimInternal): Promise<boolean> => {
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
        const stream = this.redis.scanStream({match: this.getKey("*")});
        stream.on("data", async (keys) => { 
            if (keys.length) {await this.redis.unlink(keys);}
            console.log(`SCRIMS ARE PURGED:\n${keys}`);
        });
    }

    getScrimBySnowflake = async (snowflake: string): Promise<ScrimInternal> => {
        console.log(`This key is being fetched: ${this.getKey(snowflake)}`);

        const serializedScrim = await this.redis.get(this.getKey(snowflake));
        if (!serializedScrim) {throw new Error(`${snowflake} scrim not found.`);}
        const scrim = JSON.parse(serializedScrim) as ScrimInternal;
        return scrim;
    }

    /**
     * Returns true if the if the provided snowflake is a playerId or messageId on any scrim.
     */
    isQueued = async (snowflake: Snowflake): Promise<boolean> => {
        return Boolean(await this.redis.exists(this.getKey(snowflake)));
    }

    saveScrimSettings = async (scrim: ScrimInternal): Promise<boolean> => { 
        const settings = new ScrimSettings(scrim);
        const serializedSettings = JSON.stringify(settings);
        await this.redis.set(this.getSettingsKey(scrim.authorDiscordId), serializedSettings);
        return true;
    }
    
    getScrimSettings = async (snowflake: Snowflake): Promise<ScrimSettings | undefined> => { 
        const settings = await this.redis.get(this.getSettingsKey(snowflake));
        return settings
            ? JSON.parse(settings) as ScrimSettings
            : undefined;
    }
}