import {inject, injectable} from "inversify";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {TYPES} from "../types";
import {Redis} from "ioredis";
import {Snowflake} from "discord.js";
import {ScrimSettings} from "../../models/internal/Scrim/ScrimSettings";
import {Job} from "bullmq";
import {IPlayerService} from "../Player/PlayerService";
import {MikroORM} from "@mikro-orm/core";
import {ScrimInput} from "../../models/db/Scrim/Scrim.inputs";
import {SeriesInput} from "../../models/db/Series/Series.inputs";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {ISeriesService} from "../Series/SeriesService";
import {IScrimService} from "./ScrimService";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import {Client} from "@typeit/discord";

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
     * Get the hostDiscordId for any key.
     * be sure to use .isQueued() before using this if you aren't sure you'll get a scrim.
     */
    getScrimHostIdBySnowflake(snowflake: Snowflake): Promise<string>;

    /**
     * Uses master keys to get only 1 copy of each scrim.
     */
    getAllScrims(): Promise<Array<ScrimInternal>>;

    /**
     * Returns true if a snowflake has a key.
     */
    isQueued(snowflake: Snowflake): Promise<boolean>;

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

    getScrimHostIdBySnowflake = async (snowflake: string): Promise<string> => {
        const jobId = await this.redis.get(this.getKey(snowflake));
        if (!jobId) {
            throw new Error(`Scrim Key ${snowflake} not found.`);
        }

        return jobId;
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

    /**
     * Returns true if the if the provided snowflake is a playerId or messageId on any scrim.
     */
    isQueued = async (snowflake: Snowflake): Promise<boolean> => {
        return Boolean(await this.redis.exists(this.getKey(snowflake)));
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

        const scrimInput = new ScrimInput();
        scrimInput.mode = scrim.mode;
        scrimInput.author = author.id;
        scrimInput.type = scrim.scrimType;
        scrimInput.baseScrimPoints = 5;
        scrimInput.host = host?.id ?? author.id;
        const dbScrim = await this.scrimService.createScrim(scrimInput);

        const seriesInput = new SeriesInput();
        seriesInput.league = scrim.league;
        seriesInput.submission_timestamp = new Date();
        seriesInput.scheduled_time = new Date(scrim.createdTime);
        seriesInput.scrim = dbScrim.id;
        const dbSeries = await this.seriesService.createSeries(seriesInput);

        for (const seriesReplay of scrim.seriesReplays) {
            seriesReplay.series = dbSeries;
            const dbSeriesReplay = this.orm.em.create(SeriesReplay, seriesReplay);
            dbSeriesReplay.playerExtraStats.getItems().forEach(pes => {
                pes.coreStats = dbSeriesReplay.playerCoreStats.getItems().filter((pcs) => pcs.player.id === pes.player.id)[0];
            });
            await this.orm.em.persistAndFlush(dbSeriesReplay);
        }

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
        return [...new Set([
            ...scrim.playerDiscordIds,
            ...scrim.messageIds
        ])];
    }

    private getSettingsKey = (playerId: Snowflake): string => {
        return `scrimSettings:${playerId}`;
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