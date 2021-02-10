import {inject, injectable} from "inversify";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {TYPES} from "../types";
import {Redis} from "ioredis";
import {Snowflake} from "discord.js";
import {ScrimSettings} from "../../models/internal/Scrim/ScrimSettings";
import { ScrimState } from "../../models/internal/Scrim/ScrimState";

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
     * Saves a serialized scrim onto multiple snowflakes as keys.
     * Saves a copy using a master key as well, so we can easily fetch only 1 of each scrim.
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
     * Unlinks all instances of a key or masterKey.
     */
    purgeAllScrims(): Promise<void>;

    /**
     * Get a scrim by any one of its snowflakes.
     * Throws an error if no scrim is found, 
     * be sure to use .isQueued() before using this if you aren't sure you'll get a scrim.
     * @param snowflake 
     */
    getScrimBySnowflake(snowflake: Snowflake): Promise<ScrimInternal>;

    /**
     * Uses master keys to get only 1 copy of each scrim.
     */
    getAllScrims(): Promise<Array<ScrimInternal>>;

    /**
     * Returns true if the snowflake is tied to any scrim.
     * @param snowflake 
     */
    isQueued(snowflake: Snowflake): Promise<boolean>;

    /**
     * Get a random password from a pregenerated list.
     */
    getUniquePassword(): Promise<string>;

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

    private pGen = new PasswordGenerator();

    /**
     * Always counting, never forgetting.
     */
    private getScrimId = async (): Promise<number> => {
        const current = await this.redis.get("scrimId:") ?? 0;
        const next = Number(current) + 1;
        await this.redis.set("scrimId:", next);
        return next;
    }

    /**
     * All values are the master key's id.
     * @param snowflake 
     */
    private getKey = (snowflake: Snowflake): string => { 
        return `scrimKey:${snowflake}`;
    }

    /**
     * Saved once per scrim with a unique key, so we can easily get a single copy of all scrims.
     * @param snowflake 
     */
    private getMasterKey = (snowflake: Snowflake): string => { 
        return `scrimMaster:${snowflake}`;
    }
    
    private getKeysFromScrim = (scrim: ScrimInternal): Array<string> => { 
        // Sets automatically filter out duplicates upon construction
        return [...new Set([
            ...scrim.playerDiscordIds,
            ...scrim.messageIds
        ])];
    }

    private getSettingsKey = (playerId: Snowflake): string => { 
        return `scrimSettings:${playerId}`;
    }
    
    saveScrim = async (scrim: ScrimInternal): Promise<boolean> => {
        console.log(`!!! SCRIM SAVED: \n${JSON.stringify(scrim, null, 2)}`);

        const serializedScrim = JSON.stringify(scrim);
        await Promise.all([
            this.redis.set(this.getMasterKey(scrim.authorDiscordId), serializedScrim),
            ...this.getKeysFromScrim(scrim).map(e => this.redis.set(this.getKey(e), serializedScrim))
        ]);
        return true;
    }

    purgeScrim = async (scrim: ScrimInternal): Promise<boolean> => {
        console.log(`!!! SCRIM PURGED: \n${JSON.stringify(scrim, null, 2)}`);

        await Promise.all([
            this.redis.del(this.getMasterKey(scrim.authorDiscordId)),
            ...this.getKeysFromScrim(scrim).map(async e => this.redis.del(this.getKey(e)))
        ]);
        return true;
    }

    purgeScrimBySnowflake = async (snowflake: Snowflake): Promise<boolean> => { 
        if (this.redis.exists(this.getKey(snowflake))) { 
            return Boolean(await this.redis.del(this.getKey(snowflake)));
        }
        return false;
    }

    purgeAllScrims = async (): Promise<void> => {
        let stream = this.redis.scanStream({match: this.getKey("*")});
        stream.on("data", async (keys) => { 
            if (keys.length) {await this.redis.unlink(keys);}
        });
        
        stream = this.redis.scanStream({match: this.getMasterKey("*")});
        stream.on("data", async (keys) => {
            if (keys.length) {await this.redis.unlink(keys);}
        });
    }

    getScrimBySnowflake = async (snowflake: string): Promise<ScrimInternal> => {
        const serializedScrim =
            await this.redis.get(this.getKey(snowflake)) ?? 
            await this.redis.get(this.getMasterKey(snowflake));
        if (!serializedScrim) {throw new Error(`Scrim Key ${snowflake} not found.`);}
        
        const scrim = JSON.parse(serializedScrim) as ScrimInternal;
        return scrim;
    }

    getAllScrims = async (): Promise<Array<ScrimInternal>> => {
        return new Promise((resolve) => { 
            const stream = this.redis.scanStream({match: this.getMasterKey("*")});
            stream.on("data", async (keys) => {
                const scrims: Array<ScrimInternal> = [];
                if (keys.length) {
                    for (const masterKey of keys) {
                        const serializedScrim = await this.redis.get(masterKey);
                        if (serializedScrim) {
                            const scrim = JSON.parse(serializedScrim) as ScrimInternal;
                            scrims.push(scrim);
                        }
                    }
                }
                resolve(scrims);
            });
        });
    }

    /**
     * Returns true if the if the provided snowflake is a playerId or messageId on any scrim.
     */
    isQueued = async (snowflake: Snowflake): Promise<boolean> => {
        return Boolean(await this.redis.exists(this.getKey(snowflake)));
    }

    getState = async (snowflake: Snowflake): Promise<ScrimState> => { 
        return (await this.getScrimBySnowflake(snowflake)).state;
    }

    getUniquePassword = async (): Promise<string> => {
        return this.pGen.getPassword(await this.getScrimId());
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