import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {MikroORM, QueryOrder} from "@mikro-orm/core";
import {PlayerStatsCore} from "../../models/db/PlayerStatsCore/PlayerStatsCore.type";
import {EloData} from "../../models/db/EloData/EloData.type";
import {EntityManager, PostgreSqlDriver, QueryBuilder} from "@mikro-orm/postgresql";
import {BatchEloData} from "./EloService";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import {IDateTimeService} from "../DateTime/DateTimeService";


export interface IEloDbService {
    getNewEloData(coreStat: PlayerStatsCore, newElo: number, prevEloDatas: Map<number, EloData>, chain: number): Promise<EloData>;

    getPlayerChain(playerId: number): Promise<number>;

    getPlayerElo(playerId: number): Promise<EloData>;

    getNewElo(playerId: number, initialElo: number, maxChain: number): EloData;

    saveEloData(data: EloData | BatchEloData, em?: EntityManager): Promise<EloData | BatchEloData>;

    getMinMaxEloDataForPlayer(playerId: number): Promise<{ min: EloData, max: EloData }>;

    getRankOutEligiblePlayerIds(): Promise<number[]>;

    getMaxEloAndPlayerIdForPlayersWithEloInTheLastWeek(): Promise<Record<number, number>>;
}

@injectable()
export class EloDbService implements IEloDbService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @inject(TYPES.DateTimeService) dts: IDateTimeService;

    getMaxChainQuery(playerId: number | unknown): QueryBuilder<EloData> {
        const qb = (this.orm.em as EntityManager).createQueryBuilder(EloData, "max_chain");
        return qb.select("*", true)
            .where({player: {id: playerId}})
            .orderBy({chain: QueryOrder.DESC}).limit(1);
    }

    async getNewEloData(coreStat: PlayerStatsCore, newElo: number, prevEloDatas: Map<number, EloData>, chain: number): Promise<EloData> {
        return this.orm.em.create(EloData, {
            player: coreStat.player,
            replay: coreStat.replay,
            elo: newElo,
            previousNode: prevEloDatas.get(coreStat.player.id),
            chain
        });
    }

    async getPlayerElo(playerId: number): Promise<EloData> {
        const maxChain = await this.getPlayerChain(playerId);
        return this.orm.em.findOneOrFail(EloData, {
            player: playerId,
            nextNode: null,
            chain: maxChain
        }, {populate: true});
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
            await this.dls.debug(data.toString(), "Saving Elo...");
            await realEm.persistAndFlush(data);
        } else {
            await this.dls.debug(data.toString(), "Saving Elo...");
            await realEm.persistAndFlush([...data.values()]);
        }
        return data;
    }

    async getMinMaxEloDataForPlayer(playerId: number): Promise<{ min: EloData, max: EloData }> {
        const chain = await this.getPlayerChain(playerId);
        const max = await this.orm.em.findOneOrFail(EloData, {
            player: {id: playerId},
            chain: chain
        }, {populate: false, orderBy: {elo: QueryOrder.DESC}});
        const min = await this.orm.em.findOneOrFail(EloData, {
            player: {id: playerId},
            chain: chain
        }, {populate: false, orderBy: {elo: QueryOrder.ASC}});
        return {min, max};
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

    async getMaxEloAndPlayerIdForPlayersWithEloInTheLastWeek(): Promise<Record<number, number>> {
        const targetDate = this.dts.getPreviousMondayForDate(new Date());
        const qb = (this.orm.em as EntityManager<PostgreSqlDriver>).createQueryBuilder(EloData, "a");
        const knex = (this.orm.em as EntityManager<PostgreSqlDriver>).getKnex();
        const maxChainQuery = this.getMaxChainQuery(knex.ref("a.player_id")).select("chain").getKnexQuery();

        const result: {player:number, elo: number}[] = await qb.select(["player_id", "elo"], true)
            .where( {chain: {$eq: maxChainQuery}})
            .andWhere({
                created_at: {
                    $gte: targetDate
                }
            }).execute();
        return result.reduce<Record<number,number>>(
            (c, v) => {
                if(!c.hasOwnProperty(v.player)) {
                    c[v.player] = v.elo;
                } else if (c[v.player] < v.elo) {
                    c[v.player] = v.elo;
                }
                return c;
            }, {} as Record<number,number>
        );
    }


}