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
import {Client} from "@typeit/discord";
import {PlayerStatsCore} from "../../models/db/PlayerStatsCore/PlayerStatsCore.type";
import {Scrim} from "../../models/db/Scrim/Scrim.type";
import {Series} from "../../models/db/Series/Series.type";
import {TeamCoreStats} from "../../models/db/TeamCoreStats/TeamCoreStats.type";
import {PlayerStats} from "../../models/db/PlayerStats/PlayerStats.type";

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
     * Delete all keys and masterKeys.
     */
    purgeAllScrims(): Promise<void>;

    /**
     * Get the scrim by any snowflake. Returns undefined if no scrim is found.
     */
    getScrimBySnowflake(snowflake: Snowflake): Promise<ScrimInternal | undefined>;

    /**
     * Uses master keys to get only 1 copy of each scrim.
     */
    getAllScrims(): Promise<Array<ScrimInternal>>;

    /**
     * Get a random password from a pre-generated list.
     */
    getUniquePassword(): Promise<string>;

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
    saveScrimToDatabase(scrim: ScrimInternal): Promise<boolean>;
}

@injectable()
export class ScrimManagerService implements IScrimManagerService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.Redis) redis: Redis;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.ScrimService) scrimService: IScrimService;
    @inject(TYPES.SeriesService) seriesService: ISeriesService;

    private pGen = new PasswordGenerator();

    saveScrimToRedis = async (scrim: ScrimInternal): Promise<boolean> => {
        await Promise.all([
            this.redis.set(this.getMasterKey(scrim.hostDiscordId), JSON.stringify(scrim)),
            ...this.getKeysFromScrim(scrim).map(e => this.redis.set(this.getKey(e), scrim.hostDiscordId))
        ]);
        this.logScrim(scrim, `${scrim.state} Scrim saved.`);
        return true;
    }

    purgeScrim = async (scrim: ScrimInternal): Promise<boolean> => {
        await Promise.all([
            this.redis.del(this.getMasterKey(scrim.hostDiscordId)),
            ...this.getKeysFromScrim(scrim).map(e => this.redis.del(this.getKey(e)))
        ]);
        this.logScrim(scrim, `${scrim.state} Scrim purged.`);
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

    purgeAllScrims = async (): Promise<void> => {
        let stream = this.redis.scanStream({match: this.getKey("*")});
        stream.on("data", async (keys) => {
            if (keys.length) {
                await this.redis.unlink(keys);
            }
        });

        stream = this.redis.scanStream({match: this.getMasterKey("*")});
        stream.on("data", async (keys) => {
            if (keys.length) {
                await this.redis.unlink(keys);
            }
        });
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

    getUniquePassword = async (): Promise<string> => {
        return this.pGen.getPassword(await this.getScrimId());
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

    saveScrimToDatabase = async (scrim: ScrimInternal): Promise<boolean> => {
        const author = await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId);
        const host = scrim.authorDiscordId === scrim.hostDiscordId
            ? author
            : await this.playerService.getPlayerByDiscordId(scrim.hostDiscordId);

        // Create Scrim
        const dbScrim: Scrim = await this.orm.em.create(Scrim, {
            mode: scrim.mode,
            author: author.id,
            type: scrim.scrimType,
            baseScrimPoints: 5,
            host: host.id
        });
        // Create series
        const dbSeries: Series = await this.orm.em.create(Series, {
            league: scrim.league,
            submission_timestamp: new Date(),
            scrim: dbScrim,
        });

        const seriesReplays = await Promise.all(scrim.seriesReplays.map(async (sr) => {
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

        await this.orm.em.persistAndFlush([dbSeries, ...seriesReplays]);

        this.logScrim(scrim, `${scrim.state} Scrim saved to database.`);
        return true;
    }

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

    private logScrim = async (scrim: ScrimInternal, title: string) => {
        const author = `${await this.discordClient.users.fetch(scrim.authorDiscordId) ?? scrim.authorDiscordId}`;
        const host = `${await this.discordClient.users.fetch(scrim.hostDiscordId) ?? scrim.hostDiscordId}`;
        const players = `${scrim.playerDiscordIds.map(async e => await this.discordClient.users.fetch(e))}`;
        await this.dls.debug(
            `\`AUTHOR  :\` ${author}
            \`HOST    :\` ${host}
            \`PLAYERS :\` ${players}
            \`STATE   :\` ${scrim.state}
            \`TYPE    :\` ${scrim.scrimType}`,
            title
        );
    }
}