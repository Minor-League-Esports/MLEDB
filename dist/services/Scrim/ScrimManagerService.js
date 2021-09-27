"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScrimManagerService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
const ScrimSettings_1 = require("../../models/internal/Scrim/ScrimSettings");
const core_1 = require("@mikro-orm/core");
const SeriesReplay_type_1 = require("../../models/db/SeriesReplay/SeriesReplay.type");
const PlayerStatsCore_type_1 = require("../../models/db/PlayerStatsCore/PlayerStatsCore.type");
const Scrim_type_1 = require("../../models/db/Scrim/Scrim.type");
const Series_type_1 = require("../../models/db/Series/Series.type");
const TeamCoreStats_type_1 = require("../../models/db/TeamCoreStats/TeamCoreStats.type");
const PlayerStats_type_1 = require("../../models/db/PlayerStats/PlayerStats.type");
let ScrimManagerService = class ScrimManagerService {
    constructor() {
        this.saveScrimToRedis = async (scrim) => {
            await Promise.all([
                this.redis.set(this.getMasterKey(scrim.hostDiscordId), JSON.stringify(scrim)),
                ...this.getKeysFromScrim(scrim).map(e => this.redis.set(this.getKey(e), scrim.hostDiscordId))
            ]);
            return true;
        };
        this.purgeScrim = async (scrim) => {
            await Promise.all([
                this.redis.del(this.getMasterKey(scrim.hostDiscordId)),
                ...this.getKeysFromScrim(scrim).map(e => this.redis.del(this.getKey(e)))
            ]);
            return true;
        };
        this.purgeScrimBySnowflake = async (snowflake) => {
            if (await this.redis.exists(this.getKey(snowflake))) {
                return Boolean(await this.redis.del(this.getKey(snowflake)));
            }
            if (await this.redis.exists(this.getMasterKey(snowflake))) {
                return Boolean(await this.redis.del(this.getKey(snowflake)));
            }
            return false;
        };
        this.getScrimBySnowflake = async (snowflake) => {
            const scrimHostId = await this.redis.get(this.getKey(snowflake));
            if (!scrimHostId) {
                return;
            }
            const serializedScrim = await this.redis.get(this.getMasterKey(scrimHostId));
            if (!serializedScrim) {
                return;
            }
            return JSON.parse(serializedScrim);
        };
        this.getAllScrims = async () => {
            return new Promise((resolve) => {
                const stream = this.redis.scanStream({ match: this.getMasterKey("*") });
                const scrims = [];
                stream.on("data", async (keys) => {
                    if (keys.length) {
                        for (const masterKey of keys) {
                            const serializedScrim = await this.redis.get(masterKey);
                            if (serializedScrim) {
                                const scrim = JSON.parse(serializedScrim);
                                scrims.push(scrim);
                            }
                        }
                    }
                });
                stream.on("end", () => {
                    resolve(scrims);
                });
            });
        };
        this.saveScrimSettings = async (scrim) => {
            const settings = new ScrimSettings_1.ScrimSettings(scrim);
            const serializedSettings = JSON.stringify(settings);
            await this.redis.set(this.getSettingsKey(scrim.hostDiscordId), serializedSettings);
            return true;
        };
        this.getScrimSettings = async (snowflake) => {
            const settings = await this.redis.get(this.getSettingsKey(snowflake));
            return settings
                ? JSON.parse(settings)
                : undefined;
        };
        this.saveScrimToDatabase = async (scrim) => {
            const author = await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId);
            const host = scrim.authorDiscordId === scrim.hostDiscordId
                ? author
                : await this.playerService.getPlayerByDiscordId(scrim.hostDiscordId);
            // Create Scrim
            const dbScrim = await this.orm.em.create(Scrim_type_1.Scrim, {
                mode: scrim.mode,
                author: author.id,
                type: scrim.scrimType,
                baseScrimPoints: scrim.baseScrimPoints * await this.getScrimPointsMultiplier(),
                host: host.id
            });
            // Create series
            const dbSeries = await this.orm.em.create(Series_type_1.Series, {
                league: scrim.league,
                mode: scrim.mode,
                submission_timestamp: new Date(),
                scrim: dbScrim,
            });
            await Promise.all(scrim.seriesReplays.map(async (sr) => {
                if (!sr.teamStatsArray) {
                    await this.ls.log(`Expected team stats array!\n${sr}`);
                    throw new Error("Expected team stats array!");
                }
                const teamStats = sr.teamStatsArray.map(tsa => this.orm.em.create(TeamCoreStats_type_1.TeamCoreStats, tsa));
                if (!sr.playerCoreStatsArray) {
                    await this.ls.log(`Expected player core stats array!\n${sr}`);
                    throw new Error("Expected player core stats array!");
                }
                const playerCoreStats = sr.playerCoreStatsArray.map(pcs => this.orm.em.create(PlayerStatsCore_type_1.PlayerStatsCore, pcs));
                if (!sr.playerExtraStatsArray) {
                    await this.ls.log(`Expected player stats array!\n${sr}`);
                    throw new Error("Expected player stats array!");
                }
                const playerExtraStats = sr.playerExtraStatsArray.map(pxs => {
                    const pcs = playerCoreStats.find(pcs => {
                        // Serialization / Deserialization is a *real* pain in the ass...
                        return pcs.player.id === pxs.player;
                    });
                    if (!pcs) {
                        throw new Error("No matching player core stats found!");
                    }
                    pxs.coreStats = pcs;
                    return this.orm.em.create(PlayerStats_type_1.PlayerStats, pxs);
                });
                return this.orm.em.create(SeriesReplay_type_1.SeriesReplay, {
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
        };
        /**
         * Always counting, never forgetting.
         */
        this.getScrimCount = async () => {
            var _a;
            const current = (_a = await this.redis.get("scrimId:")) !== null && _a !== void 0 ? _a : 0;
            const next = Number(current) + 1;
            await this.redis.set("scrimId:", next);
            return next;
        };
        this.getScrimToggle = async () => {
            return Number(await this.redis.get("scrimToggle") || 1);
        };
        this.setScrimToggle = async () => {
            const num = await this.getScrimToggle();
            await this.redis.set("scrimToggle", num ? 0 : 1);
            return await this.getScrimToggle();
        };
        this.getBestOfToggle = async () => {
            return Number(await this.redis.get("scrimToggleBestOf") || 1);
        };
        this.setBestOfToggle = async () => {
            const num = await this.getBestOfToggle();
            await this.redis.set("scrimToggleBestOf", num ? 0 : 1);
            return await this.getBestOfToggle();
        };
        this.isQueueBanned = async (playerId) => {
            return Boolean(await this.redis.get(`scrimBan:${playerId}`));
        };
        this.delQueueBan = async (playerId) => {
            await this.redis.del(`scrimBan:${playerId}`);
            return true;
        };
        this.setQueueBanAndInc = async (playerId, opts) => {
            await this.redis.set(`scrimBan:${playerId}`, opts.reason, "ex", opts.length);
            await this.setQueueBanCount(playerId);
            return true;
        };
        this.clearScrimPointsMultiplier = async () => {
            await this.redis.del("scrimPointsMultiplier");
            return this.getScrimPointsMultiplier();
        };
        this.setScrimPointsMultiplier = async (mult, moment) => {
            // TODO how do we want to handle expiry of config at a specific date? Do we want to maintain that functionality, or just manually change values?
            await this.redis.set("scrimPointsMultiplier", mult, "ex", moment.unix());
            return this.getScrimPointsMultiplier();
        };
        this.getScrimPointsMultiplier = async () => {
            var _a;
            return Number((_a = await this.redis.get("scrimPointsMultiplier")) !== null && _a !== void 0 ? _a : 1);
        };
        this.getQueueBanCount = async (playerId) => {
            const count = await this.redis.get(`scrimBanCount:${playerId}`);
            return Number(count !== null && count !== void 0 ? count : 0);
        };
        this.setQueueBanCount = async (playerId, count) => {
            if (count === undefined) {
                const current = await this.getQueueBanCount(playerId);
                count = current + 1;
            }
            await this.redis.set(`scrimBanCount:${playerId}`, count);
            return this.getQueueBanCount(playerId);
        };
        this.getQueueBanReason = async (playerId) => {
            return this.redis.get(`scrimBan:${playerId}`);
        };
        this.getQueueBanDefaultLength = async (playerId) => {
            const length = 60 * 60 * 12;
            const count = await this.getQueueBanCount(playerId);
            return (2 * count) * length;
        };
        this.getQueueBanExpirationDate = async (playerId) => {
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
        };
        this.wipeAllQueueBans = async () => {
            return new Promise((resolve) => {
                const stream = this.redis.scanStream({ match: "scrimBan:*" });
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
        };
        /**
         * All values are the master key's id.
         */
        this.getKey = (snowflake) => {
            return `scrimKey:${snowflake}`;
        };
        /**
         * Saved once per scrim with a unique key, so we can easily get a single copy of all scrims.
         */
        this.getMasterKey = (snowflake) => {
            return `scrimMaster:${snowflake}`;
        };
        this.getKeysFromScrim = (scrim) => {
            // Sets automatically filter out duplicates upon construction
            // the host is only sometimes a player, so we include them separately
            return [...new Set([
                    scrim.hostDiscordId,
                    ...scrim.playerDiscordIds,
                    ...scrim.messageIds
                ])];
        };
        this.getSettingsKey = (snowflake) => {
            return `scrimSettings:${snowflake}`;
        };
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], ScrimManagerService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.Redis),
    __metadata("design:type", Object)
], ScrimManagerService.prototype, "redis", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ScrimManagerService.prototype, "ls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], ScrimManagerService.prototype, "playerService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimService),
    __metadata("design:type", Object)
], ScrimManagerService.prototype, "scrimService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeriesService),
    __metadata("design:type", Object)
], ScrimManagerService.prototype, "seriesService", void 0);
ScrimManagerService = __decorate([
    (0, inversify_1.injectable)()
], ScrimManagerService);
exports.ScrimManagerService = ScrimManagerService;
