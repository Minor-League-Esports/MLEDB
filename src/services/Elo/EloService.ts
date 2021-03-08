import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {EloData} from "../../models/db/EloData/EloData.type";
import {MikroORM, QueryOrder} from "@mikro-orm/core";
import {EntityManager} from "@mikro-orm/postgresql";
import {ISeriesReplayService} from "../SeriesReplay/SeriesReplayService";
import {Color} from "../../models/db/Enums/Color";
import {PlayerStatsCore} from "../../models/db/PlayerStatsCore/PlayerStatsCore.type";
import {TeamCoreStats} from "../../models/db/TeamCoreStats/TeamCoreStats.type";
import {Mode} from "../../models/db/Enums/Mode";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {League} from "../../models/db/Enums/League";
import {Player} from "../../models/db/Player/Player.type";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";

type BatchEloData = Map<number, EloData>;

export interface IEloService {
    /**
     * Given a replayId, return a set of EloDatas grouped by Player Id
     * If no nodes already exist for the replayId, assume the most recent node with no nextId to be accurate Elo (First Time)
     * Else use the previous nodes referenced in the existing nodes (Recalculating)
     */
    calculatePlayerElos(replayId: number): Promise<BatchEloData>;

    /**
     * Create an initial node for a player
     */
    initializePlayer(playerId: number, initialElo: number): Promise<EloData>;

    /**
     * If no next for the player, update the salary for the player
     */
    saveEloData(data: EloData | BatchEloData): Promise<EloData | BatchEloData>;

    /**
     * Gives the most recent Elo node for a player.
     */
    getPlayerElo(playerId: number): Promise<EloData>;

    getSalaryByEloAndLeague(elo: number, league: League): number;
}

type TeamAggregate<T> = {
    [Color.BLUE]: T,
    [Color.ORANGE]: T
};

@injectable()
export class EloService implements IEloService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.SeriesReplayService) srs: ISeriesReplayService;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;

    modeNumberLookup = {
        [Mode.SOLO]: 1,
        [Mode.DOUBLES]: 2,
        [Mode.STANDARD]: 3
    };
    kFactors = {
        [League.PREMIER]: 19,
        [League.MASTER]: 14.5,
        [League.CHAMPION]: 13.5,
        [League.ACADEMY]: 22,
        [League.FOUNDATION]: 24.5,
    };

    getMode(replay: SeriesReplay): Mode {
        if(replay.series.scrim) {
            return replay.series.scrim.mode;
        } else if (replay.series.fixture) {
            // TODO identify where a league match should store it's mode. (Or if it should be stored at all)
            return replay.series.mode;
        } else {
            throw new Error("Series does not have a scrim or a fixture!");
        }
    }

    async calculatePlayerElos(replayId: number): Promise<BatchEloData> {
        const replay = await this.srs.getSeriesReplayById(replayId, true);
        const participants = replay.playerCoreStats.getItems().map(pcs => pcs.player);
        const prevEloDatas = await this.getPreviousEloDatas(participants);
        const coreStats = replay.playerCoreStats.getItems();
        const teamStats = replay.teamStats.getItems();


        if(replay.series.league === League.UNKNOWN) throw new Error("Cannot calculate ELO for series with unknown league");
        const kFactor = this.kFactors[replay.series.league];

        const eloSumByTeam = this.getEloSumByTeam(coreStats, prevEloDatas);
        const goalDiffByTeam = this.getGoalDiffByTeam(teamStats);
        const mvprSumByTeam = this.getMvprSumsByTeam(coreStats);

        const winner = replay.winningColor;


        const numPlayers = this.modeNumberLookup[this.getMode(replay)];
        const probabilityPerTeam = this.getProbabilitiesByTeam(eloSumByTeam, numPlayers);

        const output = new Map<number, EloData>();
        for(const coreStat of coreStats) {
            let probMod;
            if(coreStat.color === winner) {
                probMod = 1 - probabilityPerTeam[coreStat.color];
            } else {
                probMod = 0 - probabilityPerTeam[coreStat.color];
            }
            const r = prevEloDatas.get(coreStat.player.id);
            if(!r) throw new Error("This should not be possible");

            const newElo = (
                // r
                (r.elo) + // We know it will exist
                // (f(GD) * K * (1-p) or (0-p)
                ((Math.log10(Math.abs(goalDiffByTeam[coreStat.color])) +1) * kFactor * probMod) +
                // + or -
                (coreStat.color === winner ? 1 : -1) *
                // (1-p) or (0-p) * (W - 1 / #p)
                (probMod * (coreStat.mvpr / mvprSumByTeam[coreStat.color]) - (1 / numPlayers))
            );
            const newEloData = this.orm.em.create(EloData, {
                player: coreStat.player,
                replay: coreStat.replay,
                elo: newElo,
                previousNode: prevEloDatas.get(coreStat.player.id),
                chain: await this.getPlayerChain(coreStat.player.id)
            });
            output.set(coreStat.player.id, newEloData);
            const prevNode = prevEloDatas.get(coreStat.player.id);
            if(!prevNode) throw new Error("This is impossible!");
            prevNode.nextNode = newEloData;
        }
        return output;

    }

    private async getPreviousEloDatas(participants: Player[]) {
        const prevEloDatas = await participants.reduce<Promise<BatchEloData>>(async (_c, v) => {
            const c = await _c;
            c.set(v.id, await this.getPlayerElo(v.id));
            return c;
        }, Promise.resolve(new Map<number, EloData>()));
        return prevEloDatas;
    }

    private getEloSumByTeam(coreStats: PlayerStatsCore[], prevEloDatas: Map<number, EloData>) {
        const eloSumByTeam: TeamAggregate<number> = coreStats.reduce<any>((r: any, v: PlayerStatsCore) => {
            const prevElo = prevEloDatas.get(v.player.id);
            if (!prevElo) throw new Error("Could not find previous Elo Data. This should literally never occur and something is very broken.");
            r[v.color] += prevElo.elo;
            return r;
        }, {[Color.BLUE]: 0, [Color.ORANGE]: 0});
        return eloSumByTeam;
    }

    private getGoalDiffByTeam(teamStats: TeamCoreStats[]) {
        const goalDiffByTeam: TeamAggregate<number> = teamStats.reduce<any>((r: any, v: TeamCoreStats) => {
            r[v.color] = v.goals - v.goals_against;
            return r;
        }, {[Color.BLUE]: 0, [Color.ORANGE]: 0});
        return goalDiffByTeam;
    }

    private getMvprSumsByTeam(coreStats: PlayerStatsCore[]) {
        const mvprSumByTeam: TeamAggregate<number> = coreStats.reduce<TeamAggregate<number>>((r: TeamAggregate<number>, v: PlayerStatsCore) => {
            r[v.color] += v.mvpr;
            return r;
        }, {[Color.BLUE]: 0, [Color.ORANGE]: 0});
        return mvprSumByTeam;
    }

    private getProbabilitiesByTeam(eloSumByTeam: TeamAggregate<number>, numPlayers: number) {
        const probabilityPerTeam = Object.entries(eloSumByTeam).reduce<TeamAggregate<number>>((c: TeamAggregate<number>, [color, number]: [string, number]) => {
            const otherTeam = color === Color.BLUE ? Color.ORANGE : Color.BLUE;
            const sameTeam = color === Color.ORANGE ? Color.ORANGE : Color.BLUE;
            const otherEloAvg = eloSumByTeam[otherTeam] / numPlayers;
            const sameEloAvg = number / numPlayers;
            const pow = (otherEloAvg - sameEloAvg) / 400;
            c[sameTeam] = 1 / (1 + Math.pow(10, pow));
            return c;
        }, {[Color.BLUE]: 0, [Color.ORANGE]: 0});
        console.log(probabilityPerTeam);
        return probabilityPerTeam;
    }

    async getPlayerElo(playerId: number): Promise<EloData> {
        const maxChain = await this.getPlayerChain(playerId);
        return this.orm.em.findOneOrFail(EloData, {player: playerId, nextNode: null, chain: maxChain}, {populate: true});
    }

    async initializePlayer(playerId: number, initialElo: number): Promise<EloData> {
        const maxChain = await this.getPlayerChain(playerId);

        const newElo = this.orm.em.create(EloData, {
            player: playerId,
            replay: null,
            elo: initialElo,
            previousNode: null,
            nextNode: null,
            chain: maxChain + 1
        });

        await this.orm.em.persistAndFlush(newElo);
        return newElo;
    }

    async saveEloData(data: EloData | BatchEloData): Promise<EloData | BatchEloData> {

        if (data instanceof EloData) {
            await this.dls.debug(data.toString(), "Saving Elo...");
            await this.orm.em.persistAndFlush(data);
        } else {
            await this.dls.debug(data.toString(), "Saving Elo...");
            await this.orm.em.persistAndFlush([...data.values()]);
        }
        return data;
    }

    private async getPlayerChain(playerId: number) {
        const qb = (this.orm.em as EntityManager).createQueryBuilder(EloData);
        // Select chain from EloData, order by chain descending, take 1
        // This should find the highest chain number for a player. (or 0, if they do not have one)
        const maxChain = (await qb.select("*", true)
            .where({player: {id: playerId}})
            .orderBy({chain: QueryOrder.DESC})
            .getSingleResult())?.chain ?? 0;
        return maxChain;
    }

    salaryLookup: Map<League, Map<number, number>> = new Map<League, Map<number,number>>([
        [League.FOUNDATION, new Map<number,number>([
            [1700, 10.5],
            [1600, 10],
            [1550, 10],
            [1500, 9],
            [1450, 8.5],
            [1400, 8],
            [1350, 7.5],
            [0, 7],
        ])],
        [League.ACADEMY, new Map([
            [1700, 13],
            [1650, 12.5],
            [1550, 12],
            [1450, 11.5],
            [1400, 11],
            [0   , 10.5],
        ])],
        [League.CHAMPION, new Map([
            [1700, 15],
            [1600, 14.5],
            [1500, 14],
            [1400, 13.5],
            [0   , 13],
        ])],
        [League.MASTER, new Map([
            [1700, 17],
            [1600, 16.5],
            [1500, 16],
            [1400, 15.5],
            [0   , 15],
        ])],
        [League.PREMIER, new Map([
            [2000, 21],
            [1900, 20.5],
            [1800, 20],
            [1650, 19],
            [1600, 18.5],
            [1500, 18],
            [1700, 19.5],
            [1400, 17.5],
            [0   , 17],
        ])],
        [League.UNKNOWN, new Map([[0,0]])]
    ])

    getSalaryByEloAndLeague(elo: number, league: League): number {
        if(league === League.UNKNOWN) {
            throw new Error("Cannot lookup salary for unknown league");
        }
        const eloMins = this.salaryLookup.get(league) as Map<number,number>;
        for(const min of eloMins.keys()) {
            if(elo >= min) {
                return eloMins.get(min) as number;
            }
        }
        throw new Error(`Unable to find matching salary for elo ${elo} in league ${league}`);
    }

}