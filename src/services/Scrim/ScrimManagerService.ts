import {inject, injectable} from "inversify";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {TYPES} from "../types";
import {Redis} from "ioredis";
import {Snowflake} from "discord.js";
import {ScrimSettings} from "../../models/internal/Scrim/ScrimSettings";
import {Job} from "bullmq";
import {IPlayerService} from "../Player/PlayerService";
import {MikroORM} from "@mikro-orm/core";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {ISeriesService} from "../Series/SeriesService";
import {IScrimService} from "./ScrimService";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import {PlayerStatsCore} from "../../models/db/PlayerStatsCore/PlayerStatsCore.type";
import {Scrim} from "../../models/db/Scrim/Scrim.type";
import {Series} from "../../models/db/Series/Series.type";
import {TeamCoreStats} from "../../models/db/TeamCoreStats/TeamCoreStats.type";
import {PlayerStats} from "../../models/db/PlayerStats/PlayerStats.type";
import {Moment} from "moment-timezone";
import { IConfigService } from "../Config/ConfigService";
import { ConfigKey } from "../../models/Enums/db/ConfigKey";

export interface IScrimManagerService {
    /**
     * Save a stringified scrim in redis to the hostDiscordId, then link all players to the hostDiscordId.
     * Returns true if the scrim was successfully saved.
     */
    saveScrimToRedis(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Delete all instances of a scrim and its keys.
     * Returns true if the scrim was successfully purged.
     */
    purgeScrim(scrim: ScrimInternal, job?: Job): Promise<boolean>;

    /**
     * Delete the link between 1 player or message and its scrim.
     */
    purgeScrimBySnowflake(snowflake: Snowflake): Promise<boolean>;

    /**
     * Get the scrim by any snowflake. Returns undefined if no scrim is found.
     */
    getScrimBySnowflake(snowflake: Snowflake): Promise<ScrimInternal | undefined>;

    /**
     * Uses master keys to get only 1 copy of each scrim.
     */
    getAllScrims(): Promise<Array<ScrimInternal>>;

    /**
     * Save the settings a player used so we can reload them next time they queue.
     */
    saveScrimSettings(scrim: ScrimInternal): Promise<boolean>;

    /**
     * Return the last settings a player used, or undefined if not found.
     */
    getScrimSettings(playerId: Snowflake): Promise<ScrimSettings | undefined>;

    /**
     * Save a Scrim object to the database.
     */
    saveScrimToDatabase(scrim: ScrimInternal): Promise<Series>;

    /**
     * Get the current scrim number incremented by 1, save it, and return it.
     */
    getScrimCount(): Promise<number>;

    /**
     * Toggle whether new scrims can be created.
     */
    setScrimToggle(): Promise<number>;

    /**
     * Get whether new scrims can be created.
     */
    getBestOfToggle(): Promise<number>;

    /**
     * Toggle whether new scrims can be created.
     */
    setBestOfToggle(): Promise<number>;

    /**
     * Reset the multiplier to 1.
     */
    clearScrimPointsMultiplier(): Promise<number>;

    /**
     * Set the multiplier to the provided number.
     */
    setScrimPointsMultiplier(mult: number, moment: Moment): Promise<number>;

    /**
     * Get the current scrim points multiplier. Defaults to 1 if nothing is set.
     */
    getScrimPointsMultiplier(): Promise<number>;

    /**
     * Toggle whether new scrims can be created.
     */
    getScrimToggle(): Promise<number>;

    isQueueBanned(playerId: Snowflake): Promise<boolean>;

    delQueueBan(playerId: Snowflake): Promise<boolean>;

    /**
     * Ban someone from creating a new scrim for the provided length of time (in ms).
     */
    setQueueBanAndInc(playerId: Snowflake, scrimBanOpts: IScrimBanOpts): Promise<boolean>;

    getQueueBanCount(playerId: Snowflake): Promise<number>;

    /**
     * If no count is provided, increment the current ban count.
     */
    setQueueBanCount(playerId: Snowflake, count?: number): Promise<number>;

    getQueueBanReason(playerId: Snowflake): Promise<string | null>;

    /**
     * Return the default length of a queue ban, in seconds.
     */
    getQueueBanDefaultLength(playerId: Snowflake): Promise<number>;

    getQueueBanExpirationDate(playerId: Snowflake): Promise<Date | null>;

    wipeAllQueueBans(): Promise<void>;
}

@injectable()
export class ScrimManagerService implements IScrimManagerService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.Redis) redis: Redis;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.ScrimService) scrimService: IScrimService;
    @inject(TYPES.SeriesService) seriesService: ISeriesService;
    @inject(TYPES.ConfigService) configService: IConfigService;

    saveScrimToRedis = async (scrim: ScrimInternal): Promise<boolean> => {
        await Promise.all([
            this.redis.set(this.getMasterKey(scrim.hostDiscordId), JSON.stringify(scrim)),
            ...this.getKeysFromScrim(scrim).map(e => this.redis.set(this.getKey(e), scrim.hostDiscordId))
        ]);
        return true;
    }

    purgeScrim = async (scrim: ScrimInternal): Promise<boolean> => {
        await Promise.all([
            this.redis.del(this.getMasterKey(scrim.hostDiscordId)),
            ...this.getKeysFromScrim(scrim).map(e => this.redis.del(this.getKey(e)))
        ]);
        return true;
    }

    purgeScrimBySnowflake = async (snowflake: Snowflake): Promise<boolean> => {
        if (this.redis.exists(this.getKey(snowflake))) {
            return Boolean(await this.redis.del(this.getKey(snowflake)));
        }
        if (this.redis.exists(this.getMasterKey(snowflake))) {
            return Boolean(await this.redis.del(this.getKey(snowflake)));
        }
        return false;
    }
    
    getScrimBySnowflake = async (snowflake: string): Promise<ScrimInternal | undefined> => {
        const scrimHostId = await this.redis.get(this.getKey(snowflake));
        if (!scrimHostId) { 
            return;
        }
        const serializedScrim = await this.redis.get(this.getMasterKey(scrimHostId));
        if (!serializedScrim) { 
            return;
        }
        return JSON.parse(serializedScrim) as ScrimInternal;
    }

    getAllScrims = async (): Promise<Array<ScrimInternal>> => {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({match: this.getMasterKey("*")});
            const scrims: Array<ScrimInternal> = [];
            stream.on("data", async (keys) => {
                if (keys.length) {
                    for (const masterKey of keys) {
                        const serializedScrim = await this.redis.get(masterKey);
                        if (serializedScrim) {
                            const scrim = JSON.parse(serializedScrim) as ScrimInternal;
                            scrims.push(scrim);
                        }
                    }
                }
            });
            stream.on("end", () => {
                resolve(scrims);
            });
        });
    }

    saveScrimSettings = async (scrim: ScrimInternal): Promise<boolean> => {
        const settings = new ScrimSettings(scrim);
        const serializedSettings = JSON.stringify(settings);
        await this.redis.set(this.getSettingsKey(scrim.hostDiscordId), serializedSettings);
        return true;
    }

    getScrimSettings = async (snowflake: Snowflake): Promise<ScrimSettings | undefined> => {
        const settings = await this.redis.get(this.getSettingsKey(snowflake));
        return settings
            ? JSON.parse(settings) as ScrimSettings
            : undefined;
    }

    saveScrimToDatabase = async (scrim: ScrimInternal): Promise<Series> => {
        const author = await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId);
        const host = scrim.authorDiscordId === scrim.hostDiscordId
            ? author
            : await this.playerService.getPlayerByDiscordId(scrim.hostDiscordId);

        // Create Scrim
        const dbScrim: Scrim = await this.orm.em.create(Scrim, {
            mode: scrim.mode,
            author: author.id,
            type: scrim.scrimType,
            baseScrimPoints: scrim.baseScrimPoints * await this.getScrimPointsMultiplier(),
            host: host.id
        });

        // Create series
        const dbSeries: Series = await this.orm.em.create(Series, {
            league: scrim.league,
            mode: scrim.mode,
            submission_timestamp: new Date(),
            scrim: dbScrim,
        });

        await Promise.all(scrim.seriesReplays.map(async (sr) => {
            if(!sr.teamStatsArray) {
                console.log("Expected team stats array!");
                console.log(sr);
                throw new Error("Expected team stats array!");
            }
            const teamStats: TeamCoreStats[] = sr.teamStatsArray.map(tsa => this.orm.em.create(TeamCoreStats, tsa));

            if(!sr.playerCoreStatsArray) {
                console.log("Expected player core stats array!");
                console.log(sr);
                throw new Error("Expected player core stats array!");
            }
            const playerCoreStats: PlayerStatsCore[] = sr.playerCoreStatsArray.map(pcs => this.orm.em.create(PlayerStatsCore, pcs));

            if(!sr.playerExtraStatsArray) {
                console.log("Expected player stats array!");
                console.log(sr);
                throw new Error("Expected player stats array!");
            }
            const playerExtraStats: PlayerStats[] = sr.playerExtraStatsArray.map(pxs => {
                const pcs = playerCoreStats.find(pcs => {
                    // Serialization / Deserialization is a *real* pain in the ass...
                    return pcs.player.id === (pxs.player as unknown as number);
                });
                if(!pcs) {
                    throw new Error("No matching player core stats found!");
                }
                pxs.coreStats = pcs;
                return this.orm.em.create(PlayerStats, pxs);

            });

            return this.orm.em.create(SeriesReplay, {
                ...sr,
                series: dbSeries,
                ncp: false,
                teamStats,
                playerCoreStats,
                playerExtraStats
            });
        }));

        await this.orm.em.persistAndFlush([dbSeries]);
        return dbSeries;
    }

    /**
     * Always counting, never forgetting.
     */
    getScrimCount = async (): Promise<number> => {
        const current = await this.redis.get("scrimId:") ?? 0;
        const next = Number(current) + 1;
        await this.redis.set("scrimId:", next);
        return next;
    }

    getScrimToggle = async (): Promise<number> => {
        return Number(await this.redis.get("scrimToggle") || 1);
    }

    setScrimToggle = async (): Promise<number> => {
        const num = await this.getScrimToggle();
        await this.redis.set("scrimToggle", num ? 0 : 1);
        return await this.getScrimToggle();
    }

    getBestOfToggle = async (): Promise<number> => {
        return Number(await this.redis.get("scrimToggleBestOf") || 1);
    }

    setBestOfToggle = async (): Promise<number> => {
        const num = await this.getBestOfToggle();
        await this.redis.set("scrimToggleBestOf", num ? 0 : 1);
        return await this.getBestOfToggle();
    }
    
    isQueueBanned = async (playerId: Snowflake): Promise<boolean> => {
        return Boolean(await this.redis.get(`scrimBan:${playerId}`));
    }

    delQueueBan = async (playerId: Snowflake): Promise<boolean> => {
        await this.redis.del(`scrimBan:${playerId}`);
        return true;
    }

    setQueueBanAndInc = async (playerId: Snowflake, opts: IScrimBanOpts): Promise<boolean> => {
        await this.redis.set(`scrimBan:${playerId}`, opts.reason, "ex", opts.length);
        await this.setQueueBanCount(playerId);
        return true;
    }

    clearScrimPointsMultiplier = async (): Promise<number> => {
        const config = await this.configService.getConfigByKey(ConfigKey.SCRIM_POINTS_MULTIPLIER);
        await this.configService.setConfig(ConfigKey.SCRIM_POINTS_MULTIPLIER, "1");
        return Number(config?.value);
    }

    setScrimPointsMultiplier = async (mult: number, moment: Moment): Promise<number> => {
        // TODO how do we want to handle expiry of config at a specific date? Do we want to maintain that functionality, or just manually change values?
        await this.redis.set("scrimPointsMultiplier", mult, "ex", moment.unix());
        return this.getScrimPointsMultiplier();
    }

    getScrimPointsMultiplier = async (): Promise<number> => {
        const config = await this.configService.getConfigByKey(ConfigKey.SCRIM_POINTS_MULTIPLIER);
        return Number(config?.value ?? 1);
    }

    getQueueBanCount = async (playerId: Snowflake): Promise<number> => {
        const count = await this.redis.get(`scrimBanCount:${playerId}`);
        return Number(count ?? 0);
    }

    setQueueBanCount = async (playerId: Snowflake, count?: number): Promise<number> => {
        if (count === undefined) {
            const current = await this.getQueueBanCount(playerId);
            count = current + 1;
        }
        await this.redis.set(`scrimBanCount:${playerId}`, count);
        return this.getQueueBanCount(playerId);
    }

    getQueueBanReason = async (playerId: Snowflake): Promise<string | null> => {
        return this.redis.get(`scrimBan:${playerId}`);
    }

    getQueueBanDefaultLength = async (playerId: Snowflake): Promise<number> => {
        const length = 60 * 60 * 12;
        const count = await this.getQueueBanCount(playerId);
        return (2 * count) * length;
    }

    getQueueBanExpirationDate = async (playerId: Snowflake): Promise<Date | null> => {
        const ttl = await this.redis.ttl(`scrimBan:${playerId}`);
        switch (ttl) {
            // no key found
            case -1:
                return null;
            
            // key found, no expiration
            case -2:
                return new Date();
            
            // key found, expiration found
            default:
                return new Date(new Date().getTime() + (ttl * 1000));
        }
    }

    wipeAllQueueBans = async (): Promise<void> => {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({match: "scrimBan:*"});
            stream.on("data", async (keys) => {
                if (keys.length) {
                    for (const key of keys) {
                        await this.redis.del(key);
                    }
                }
            });
            stream.on("end", () => {
                resolve();
            });
        });
    }

    /**
     * All values are the master key's id.
     */
    private getKey = (snowflake: Snowflake): string => {
        return `scrimKey:${snowflake}`;
    }

    /**
     * Saved once per scrim with a unique key, so we can easily get a single copy of all scrims.
     */
    private getMasterKey = (snowflake: Snowflake): string => {
        return `scrimMaster:${snowflake}`;
    }

    private getKeysFromScrim = (scrim: ScrimInternal): Array<string> => {
        // Sets automatically filter out duplicates upon construction
        // the host is only sometimes a player, so we include them separately
        return [...new Set([
            scrim.hostDiscordId,
            ...scrim.playerDiscordIds,
            ...scrim.messageIds
        ])];
    }

    private getSettingsKey = (snowflake: Snowflake): string => {
        return `scrimSettings:${snowflake}`;
    }
}

export interface IScrimBanOpts {
    /**
     * In seconds
     */
    length: number;
    reason: string;
}
