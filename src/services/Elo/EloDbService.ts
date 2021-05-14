import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {EntityData, MikroORM, Populate, QueryOrder, RequestContext} from "@mikro-orm/core";
import {PlayerStatsCore} from "../../models/db/PlayerStatsCore/PlayerStatsCore.type";
import {EloData} from "../../models/db/EloData/EloData.type";
import {EntityManager, PostgreSqlDriver, QueryBuilder} from "@mikro-orm/postgresql";
import {BatchEloData} from "./EloService";
import {ILogService} from "../Log/LogService";
import {IDateTimeService} from "../DateTime/DateTimeService";
import { Player } from "../../models/db/Player/Player.type";

export interface IEloDbService {
    getNewEloData(coreStat: PlayerStatsCore, newElo: number, prevEloDatas: Map<number, EloData>, chain: number): Promise<EloData>;

    getPlayerChain(playerId: number): Promise<number>;

    getPreviousEloDatas(participants: Player[], replayId?: number): Promise<Map<number, EloData>>;

    getLastPlayerElo(playerId: number, replayId?: number): Promise<EloData>;

    getNewElo(playerId: number, initialElo: number, maxChain: number): EloData;

    saveEloData(data: EloData | BatchEloData, em?: EntityManager): Promise<EloData | BatchEloData>;

    updateEloData(data: EntityData<EloData>, id: number): Promise<EloData>
    
    getRankOutEligiblePlayerIds(): Promise<number[]>;

    getEffectiveEloAndPlayerIdForPlayersWithEloInTheLastWeek(): Promise<[number,number][]>;

    getBatchEloDataByReplayId(replayId: number, populate?: Populate<EloData>): Promise<BatchEloData>;

    getConnectedReplayIds(replayIds: number[]): Promise<number[]>;
}

@injectable()
export class EloDbService implements IEloDbService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.DateTimeService) dts: IDateTimeService;

    getMaxChainQuery(playerId: number | unknown): QueryBuilder<EloData> {
        const qb = (this.orm.em as EntityManager).createQueryBuilder(EloData, "max_chain");
        return qb.select("*", true)
            .where({player: {id: playerId}})
            .orderBy({chain: QueryOrder.DESC}).limit(1);
    }

    async getNewEloData(coreStat: PlayerStatsCore, newElo: number, prevEloDatas: Map<number, EloData>, chain: number): Promise<EloData> {
        return this.orm.em.create(EloData, {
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
    async getPreviousEloDatas(participants: Player[], replayId?: number): Promise<Map<number, EloData>> {
        return new Promise(resolve => RequestContext.create(this.orm.em, async () => {
            const prevEloDatas = await participants.reduce<Promise<BatchEloData>>(async (_c, v) => {
                const c = await _c;
                c.set(v.id, await this.getLastPlayerElo(v.id, replayId));
                return c;
            }, Promise.resolve(new Map<number, EloData>()));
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
    async getLastPlayerElo(playerId: number, replayId?: number): Promise<EloData> {
        const maxChain = await this.getPlayerChain(playerId);
        
        let filterQuery;
        if (replayId) { // If replayId is given, query by nextNode.replay=replayId
            filterQuery = {
                player: playerId,
                nextNode: {
                    replay: replayId
                }
            };
        } else { // If replayId is not given, query by maxChain and nextNode=null
            filterQuery = {
                player: playerId,
                chain: maxChain,
                nextNode: null
            };
        }

        return this.orm.em.findOneOrFail(EloData, filterQuery, {populate: true});
    }

    async getPlayerChain(playerId: number): Promise<number> {
        // Select chain from EloData, order by chain descending, take 1
        // This should find the highest chain number for a player. (or 0, if they do not have one)
        return (await this.getMaxChainQuery(playerId).getSingleResult())?.chain ?? 0;
    }

    getNewElo = (playerId: number, initialElo: number, maxChain: number): EloData => this.orm.em.create(EloData, {
        player: playerId,
        replay: null,
        elo: initialElo,
        previousNode: null,
        nextNode: null,
        chain: maxChain + 1
    });

    async saveEloData(data: EloData | BatchEloData, em?: EntityManager): Promise<EloData | BatchEloData> {
        const realEm = em ?? this.orm.em;
        if (data instanceof EloData) {
            await this.ls.debug(data.toString(), "Saving Elo...");
            await realEm.persistAndFlush(data);
        } else {
            console.log("==============================");
            console.log(`Saving elo_data [${Array.from(data.values()).map(ed => ed.id).join(", ")}]`);
            // console.log(data);
            await this.ls.debug(data.toString(), "Saving Elo...");
            await realEm.persistAndFlush([...data.values()]);
            console.log("==============================");
        }
        return data;
    }

    async updateEloData(data: EntityData<EloData>, id: number): Promise<EloData> {
        await this.orm.em.nativeUpdate(EloData, {id}, {...data, updated_at: new Date()});
        console.log(`Updated eloDataId=${id} to elo=${data.elo}`);

        return new Promise(resolve => RequestContext.create(this.orm.em, async () => {
            const found = await this.orm.em.findOneOrFail(EloData, {id});
            console.log(`Found updated eloDataId=${found.id} to elo=${found.elo}`);
            
            resolve(found);
        }));
    }

    async getRankOutEligiblePlayerIds(): Promise<number[]> {
        const qb = (this.orm.em as EntityManager<PostgreSqlDriver>).createQueryBuilder(EloData, "a");
        const knex = (this.orm.em as EntityManager<PostgreSqlDriver>).getKnex();
        const maxChainQuery = this.getMaxChainQuery(knex.ref("a.player_id")).select("chain").getKnexQuery();

        const result: {player:number}[] =  await qb.select("player_id", true)
            .where({chain: { $eq: maxChainQuery}})
            .andWhere({
                $or: [
                    {elo: {$gte: 1700}},
                    {elo: {$lt: 1300}}
                ]
            }).execute();

        return result.map(p => p.player);
    }

    async getEffectiveEloAndPlayerIdForPlayersWithEloInTheLastWeek(): Promise<[number,number][]> {
        const targetDate = this.dts.getPreviousMondayForDate(new Date());
        const qb = (this.orm.em as EntityManager<PostgreSqlDriver>).createQueryBuilder(EloData, "a");
        const knex = (this.orm.em as EntityManager<PostgreSqlDriver>).getKnex();
        const maxChainQuery = this.getMaxChainQuery(knex.ref("a.player_id")).select("chain").getKnexQuery();
        const currentEloSubQuery = (this.orm.em as EntityManager<PostgreSqlDriver>).createQueryBuilder(EloData, "b").select("b.elo").where({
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

        const result: {player: number,minmaxelo: number, elo: number}[] = await qb.select(["max(a.elo) + min(a.elo) as minMaxElo",`(${currentEloSubQuery})`, "a.player_id as player"])
            .where( {chain: {$eq: maxChainQuery}})
            .andWhere({
                created_at: {
                    $gte: targetDate
                }
            })
            .groupBy("player_id")
            .execute();

        return result.reduce<[number,number][]>((c,v) => {
            c.push([v.player, (v.elo + v.minmaxelo) / 3]);
            return c;
        }, []) as [number,number][];

    }

    async getBatchEloDataByReplayId(replayId: number, populate: Populate<EloData> = false): Promise<BatchEloData> {
        const eloDatas: EloData[] = await this.orm.em.find(EloData, {replay: {id: replayId}}, {populate});
        const output = new Map<number, EloData>();
        eloDatas.forEach(ed => output.set(ed.player.id, ed));
        return output;
    }

    async getConnectedReplayIds(replayIds: number[]): Promise<number[]> {
        
        const connectedSet = new Set<number>();
        
        const recurse = async (rId: number) => {
            // If replay has already been processed, no need to pursue this path any more
            if (connectedSet.has(rId)) return;
            else connectedSet.add(rId);
    
            const batchEloData = await this.getBatchEloDataByReplayId(rId, ["nextNode"]);
            for (const eloData of batchEloData.values()) {
                // If no next node, we are at a leaf node, no successive replays to process
                if (!eloData.nextNode) continue;
    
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

}