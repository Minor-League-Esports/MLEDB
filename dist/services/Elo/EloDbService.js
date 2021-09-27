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
exports.EloDbService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
const core_1 = require("@mikro-orm/core");
const EloData_type_1 = require("../../models/db/EloData/EloData.type");
let EloDbService = class EloDbService {
    constructor() {
        this.getNewElo = (playerId, initialElo, maxChain) => this.orm.em.create(EloData_type_1.EloData, {
            player: playerId,
            replay: null,
            elo: initialElo,
            previousNode: null,
            nextNode: null,
            chain: maxChain + 1
        });
    }
    getMaxChainQuery(playerId) {
        const qb = this.orm.em.createQueryBuilder(EloData_type_1.EloData, "max_chain");
        return qb.select("*", true)
            .where({ player: { id: playerId } })
            .orderBy({ chain: core_1.QueryOrder.DESC }).limit(1);
    }
    async getNewEloData(coreStat, newElo, prevEloDatas, chain) {
        return this.orm.em.create(EloData_type_1.EloData, {
            player: coreStat.player.id,
            replay: coreStat.replay.id,
            elo: newElo,
            previousNode: prevEloDatas.get(coreStat.player.id),
            chain
        });
    }
    /**
     * Gets previous Elos either with or without a replayId given. If no replayId is given, each player's leaf EloData will be returned (nextNode=null).
     * @param participants The player's for which to find previous Elo values.
     * @param replayId When given, the returned values will be the player's Elos prior to this replay.
     * @returns The player's elos.
     */
    async getPreviousEloDatas(participants, replayId) {
        return new Promise(resolve => core_1.RequestContext.create(this.orm.em, async () => {
            const prevEloDatas = await participants.reduce(async (_c, v) => {
                const c = await _c;
                c.set(v.id, await this.getLastPlayerElo(v.id, replayId));
                return c;
            }, Promise.resolve(new Map()));
            resolve(prevEloDatas);
        }));
    }
    /**
     * Gets last Elo for a player. If no replayId is given, it gets the players most up to date EloData node (leaf node, nextNode=null).
     * If replayId is given, it returns that player's last EloData object before the given replayId (nextNode.replay=replayId)
     * @param playerId The player to get Elo for.
     * @param replayId A replayId can be used to get a specific Elo in the player's history, rather than their most recent Elo.
     * @returns The player's EloData.
     */
    async getLastPlayerElo(playerId, replayId) {
        const maxChain = await this.getPlayerChain(playerId);
        let filterQuery;
        if (replayId) { // If replayId is given, query by nextNode.replay=replayId
            filterQuery = {
                player: playerId,
                nextNode: {
                    replay: replayId
                }
            };
        }
        else { // If replayId is not given, query by maxChain and nextNode=null
            filterQuery = {
                player: playerId,
                chain: maxChain,
                nextNode: null
            };
        }
        return this.orm.em.findOneOrFail(EloData_type_1.EloData, filterQuery, { populate: true });
    }
    async getPlayerChain(playerId) {
        var _a, _b;
        // Select chain from EloData, order by chain descending, take 1
        // This should find the highest chain number for a player. (or 0, if they do not have one)
        return (_b = (_a = (await this.getMaxChainQuery(playerId).getSingleResult())) === null || _a === void 0 ? void 0 : _a.chain) !== null && _b !== void 0 ? _b : 0;
    }
    async saveEloData(data, em) {
        const realEm = em !== null && em !== void 0 ? em : this.orm.em;
        if (data instanceof EloData_type_1.EloData) {
            await this.ls.debug(data.toString(), "Saving Elo...");
            await realEm.persistAndFlush(data);
        }
        else {
            await this.ls.debug(data.toString(), "Saving Elo...");
            await realEm.persistAndFlush([...data.values()]);
        }
        return data;
    }
    async updateEloData(data, id) {
        await this.orm.em.nativeUpdate(EloData_type_1.EloData, { id }, { ...data, updated_at: new Date() });
        return new Promise(resolve => core_1.RequestContext.create(this.orm.em, async () => {
            const found = await this.orm.em.findOneOrFail(EloData_type_1.EloData, { id });
            resolve(found);
        }));
    }
    async getRankOutEligiblePlayerIds() {
        const qb = this.orm.em.createQueryBuilder(EloData_type_1.EloData, "a");
        const knex = this.orm.em.getKnex();
        const maxChainQuery = this.getMaxChainQuery(knex.ref("a.player_id")).select("chain").getKnexQuery();
        const result = await qb.select("player_id", true)
            .where({ chain: { $eq: maxChainQuery } })
            .andWhere({
            $or: [
                { elo: { $gte: 1700 } },
                { elo: { $lt: 1300 } }
            ]
        }).execute();
        return result.map(p => p.player);
    }
    async getEffectiveEloAndPlayerIdForPlayersWithEloInPeriod(period = new Date()) {
        const targetDate = this.dts.getPreviousMondayForDate(period);
        const qb = this.orm.em.createQueryBuilder(EloData_type_1.EloData, "a");
        const knex = this.orm.em.getKnex();
        const maxChainQuery = this.getMaxChainQuery(knex.ref("a.player_id")).select("chain").getKnexQuery();
        const currentEloSubQuery = this.orm.em.createQueryBuilder(EloData_type_1.EloData, "b").select("b.elo").where({
            player: {
                id: {
                    $eq: knex.ref("a.player_id")
                }
            },
            nextNode: {
                $eq: null
            },
            chain: {
                $eq: maxChainQuery
            }
        }).getKnexQuery();
        const result = await qb.select(["max(a.elo) + min(a.elo) as minMaxElo", `(${currentEloSubQuery})`, "a.player_id as player"])
            .where({ chain: { $eq: maxChainQuery } })
            .andWhere({
            created_at: {
                $gte: targetDate
            }
        })
            .groupBy("player_id")
            .execute();
        return result.reduce((c, v) => {
            c.push([v.player, (v.elo + v.minmaxelo) / 3]);
            return c;
        }, []);
    }
    async getBatchEloDataByReplayId(replayId, populate = false) {
        const eloDatas = await this.orm.em.find(EloData_type_1.EloData, { replay: { id: replayId } }, { populate });
        const output = new Map();
        eloDatas.forEach(ed => output.set(ed.player.id, ed));
        return output;
    }
    async getConnectedReplayIds(replayIds) {
        const connectedSet = new Set();
        const recurse = async (rId) => {
            // If replay has already been processed, no need to pursue this path any more
            if (connectedSet.has(rId))
                return;
            else
                connectedSet.add(rId);
            const batchEloData = await this.getBatchEloDataByReplayId(rId, ["nextNode"]);
            for (const eloData of batchEloData.values()) {
                // If no next node, we are at a leaf node, no successive replays to process
                if (!eloData.nextNode)
                    continue;
                // Find successive replayIds and add the to accumulator set
                await recurse(eloData.nextNode.replay.id);
            }
        };
        // Find all replays connected to the given replayIds
        for (const replayId of replayIds) {
            await recurse(replayId);
        }
        // Don't include given replayIds in connected set
        for (const replayId of replayIds) {
            connectedSet.delete(replayId);
        }
        return Array.from(connectedSet).sort((r1, r2) => r1 - r2);
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], EloDbService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], EloDbService.prototype, "ls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DateTimeService),
    __metadata("design:type", Object)
], EloDbService.prototype, "dts", void 0);
EloDbService = __decorate([
    (0, inversify_1.injectable)()
], EloDbService);
exports.EloDbService = EloDbService;
