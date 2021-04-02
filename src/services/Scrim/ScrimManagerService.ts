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

    isScrimBanned(playerId: Snowflake): Promise<boolean>;

    getScrimBan(playerId: Snowflake): Promise<number>;

    delScrimBan(playerId: Snowflake): Promise<boolean>;

    /**
     * Ban someone from creating a new scrim for the provided length of time (in ms).
     * Defaults to 24 hours.
     */
    setScrimBan(playerId: Snowflake, length?: number): Promise<boolean>;
}

@injectable()
export class ScrimManagerService implements IScrimManagerService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.Redis) redis: Redis;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.ScrimService) scrimService: IScrimService;
    @inject(TYPES.SeriesService) seriesService: ISeriesService;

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
    
    isScrimBanned = async (playerId: Snowflake): Promise<boolean> => {
        const timestamp = await this.redis.get(`scrimBan:${playerId}`);
        if (timestamp) {
            if (Number(timestamp) > new Date().getTime()) {
                return true;
            }
            else {
                return await this.delScrimBan(playerId);
            }
        }
        else {
            return false;
        }
    }

    getScrimBan = async (playerId: Snowflake): Promise<number> => {
        const timestamp = await this.redis.get(`scrimBan:${playerId}`);
        if (timestamp) {
            return Number(timestamp);
        }
        else {
            return 0;
        }
    }

    delScrimBan = async (playerId: Snowflake): Promise<boolean> => {
        await this.redis.del(`scrimBan:${playerId}`);
        return true;
    }

    setScrimBan = async (playerId: Snowflake, length: number = 1000 * 60 * 60 * 24): Promise<boolean> => {
        await this.redis.set(`scrimBan:${playerId}`, new Date().getTime() + length); // 24 hours
        return true;
    }

    clearScrimPointsMultiplier = async (): Promise<number> => {
        await this.redis.del("scrimPointsMultiplier");
        return this.getScrimPointsMultiplier();
    }

    setScrimPointsMultiplier = async (mult: number, moment: Moment): Promise<number> => {
        await this.redis.set("scrimPointsMultiplier", mult, "ex", moment.unix());
        return this.getScrimPointsMultiplier();
    }

    getScrimPointsMultiplier = async (): Promise<number> => {
        return Number(await this.redis.get("scrimPointsMultiplier") ?? 1);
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
