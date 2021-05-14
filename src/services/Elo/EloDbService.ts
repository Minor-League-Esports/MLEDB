import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {MikroORM, QueryOrder} from "@mikro-orm/core";
import {PlayerStatsCore} from "../../models/db/PlayerStatsCore/PlayerStatsCore.type";
import {EloData} from "../../models/db/EloData/EloData.type";
import {EntityManager, PostgreSqlDriver, QueryBuilder} from "@mikro-orm/postgresql";
import {BatchEloData} from "./EloService";
import {ILogService} from "../Log/LogService";
import {IDateTimeService} from "../DateTime/DateTimeService";
import {Populate} from "@mikro-orm/core/typings";


export interface IEloDbService {
    getNewEloData(coreStat: PlayerStatsCore, newElo: number, prevEloDatas: Map<number, EloData>, chain: number): Promise<EloData>;

    getPlayerChain(playerId: number): Promise<number>;

    getPlayerElo(playerId: number, populate?: Populate<EloData>): Promise<EloData>;

    getNewElo(playerId: number, initialElo: number, maxChain: number): EloData;

    saveEloData(data: EloData | BatchEloData, em?: EntityManager): Promise<EloData | BatchEloData>;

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

    async getPlayerElo(playerId: number, populate: Populate<EloData> = false): Promise<EloData> {
        const maxChain = await this.getPlayerChain(playerId);
        return this.orm.em.findOneOrFail(EloData, {
            player: playerId,
            nextNode: null,
            chain: maxChain
        }, {populate});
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
            await this.ls.debug(data.toString(), "Saving Elo...");
            await realEm.persistAndFlush([...data.values()]);
        }
        return data;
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