import { Arg, Mutation, Query, Resolver } from "type-graphql";
import { EloData } from "./EloData.type";
import { EloDataQuery } from "./EloData.inputs";
import { TYPES } from "../../../services/types";
import { lazyInject } from "../../../services/inversify.config";
import { MikroORM } from "@mikro-orm/core";
import { IEloService } from "../../../services/Elo/EloService";
import { League } from "../Enums/League";
import { EloUpdateQueue } from "../../../jobs/EloUpdate/EloUpdate.Queue";
import { Jobs } from "../../../jobs/helpers";
import { IEloDbService } from "../../../services/Elo/EloDbService";
import { EligibilityQueue } from "../../../jobs/Queues";

@Resolver(() => EloData)
export class EloDataResolver {
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;

    // Return all instances of EloData
    @Query(() => [EloData])
    async allEloData(): Promise<Array<EloData>> {
        return await this.orm.em.find(EloData, {}, { populate: true });
    }

    @Query(() => EloData)
    async eloNode(@Arg("id") id: number): Promise<EloData> {
        return await this.orm.em.findOneOrFail(EloData, { id }, { populate: true });
    }

    @Query(() => [EloData])
    async eloNodes(@Arg("q") q: EloDataQuery): Promise<Array<EloData>> {
        return await this.orm.em.find(EloData, Object.assign(q), {
            populate: true,
        });
    }

    @Mutation(() => EloData)
    async initializePlayer(@Arg("playerId") playerId: number, @Arg("initialElo") initialElo: number): Promise<EloData> {
        return this.eloService.initializePlayer(playerId, initialElo);
    }

    @Query(() => Number)
    async getSalaryForEloAndLeague(@Arg("league") league: League, @Arg("elo") elo: number): Promise<number> {
        return this.eloService.getSalaryByEloAndLeague(elo, league);
    }

    @Mutation(() => Boolean)
    async evalElo(@Arg("replayId") replayId: number): Promise<boolean> {
        const playerElos = await this.eloService.calculatePlayerElos(replayId);
        await this.orm.em.persistAndFlush([...playerElos.values()]);
        return true;
    }

    @Mutation(() => Boolean)
    async evalElos(@Arg("replayIds", () => [Number]) replayIds: number[]): Promise<boolean> {
        let i = 0;
        for (const id of replayIds) {
            console.log(`Processing replay ${id} (${i++})`);
            const playerElos = await this.eloService.calculatePlayerElos(id);
            await this.orm.em.persistAndFlush([...playerElos.values()]);
            console.log("Next...");
        }
        return true;
    }

    @Mutation(() => Boolean)
    async evalEligibility(@Arg("scrimIds", () => [Number]) scrimIds: number[]): Promise<boolean> {
        scrimIds.forEach(id => {
            EligibilityQueue.queue.add(id.toString(), {
                dbScrimId: id,
                removeOnComplete: false,
            });
        });
        return true;
    }

    @Mutation(() => Boolean)
    async runRankouts(
        @Arg("doRankdowns", { defaultValue: true, nullable: true })
        rankdowns: boolean
    ): Promise<boolean> {
        await EloUpdateQueue.queue.add(Jobs.ELO_UPDATE, { rankdowns });
        return true;
    }

    @Query(() => [[String, String]])
    async getRankoutData(): Promise<[number, number][]> {
        const x = await this.eloDbService.getEffectiveEloAndPlayerIdForPlayersWithEloInPeriod();
        return x;
    }
}
