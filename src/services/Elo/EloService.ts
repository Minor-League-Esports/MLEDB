import {inject, injectable} from "inversify";
import {TYPES} from "../types";
import {EloData} from "../../models/db/EloData/EloData.type";
import {ISeriesReplayService} from "../SeriesReplay/SeriesReplayService";
import {Color} from "../../models/db/Enums/Color";
import {PlayerStatsCore} from "../../models/db/PlayerStatsCore/PlayerStatsCore.type";
import {TeamCoreStats} from "../../models/db/TeamCoreStats/TeamCoreStats.type";
import {Mode} from "../../models/db/Enums/Mode";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {League} from "../../models/db/Enums/League";
import {Player} from "../../models/db/Player/Player.type";
import {ILogService} from "../Log/LogService";
import {IEloDbService} from "./EloDbService";
import {IPlayerService} from "../Player/PlayerService";
import {Role} from "../../models/db/Enums/Role";
import {PlayerInput} from "../../models/db/Player/Player.inputs";

export type BatchEloData = Map<number, EloData>;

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

    getSalaryByEloAndLeague(elo: number, league: League): number;

    getPreviousEloDatas(participants: Player[]): Promise<Map<number, EloData>>;

    getEloSumByTeam(coreStats: PlayerStatsCore[], prevEloDatas: Map<number, EloData>): TeamAggregate<number>;

    getGoalDiffByTeam(teamStats: TeamCoreStats[]): TeamAggregate<number>;

    getMvprSumsByTeam(coreStats: PlayerStatsCore[]): TeamAggregate<number>;

    getProbabilitiesByTeam(eloSumByTeam: TeamAggregate<number>, numPlayers: number): TeamAggregate<number>;

    processRankOut(playerId: number, to: League, up: boolean): Promise<EloData>;
}

type TeamAggregate<T> = {
    [Color.BLUE]: T,
    [Color.ORANGE]: T
};

@injectable()
export class EloService implements IEloService {
    @inject(TYPES.SeriesReplayService) srs: ISeriesReplayService;
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.EloDbService) eloDbService: IEloDbService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    modeNumberLookup = {
        [Mode.SOLO]: 1,
        [Mode.DOUBLES]: 2,
        [Mode.STANDARD]: 3
    };
    scrimKFactors = {
        [League.PREMIER]: 12,
        // [League.PREMIER]: 19,
        // [League.PREMIER]: 14,
        [League.MASTER]: 12,
        // [League.MASTER]: 14.5,
        // [League.MASTER]: 14,
        [League.CHAMPION]: 12,
        // [League.CHAMPION]: 13.5,
        // [League.CHAMPION]: 14,
        [League.ACADEMY]: 12,
        // [League.ACADEMY]: 22,
        // [League.ACADEMY]:14,
        [League.FOUNDATION]: 12
        // [League.FOUNDATION]: 24.5,
        // [League.FOUNDATION]: 14,
    };
    leagueKFactors = {
        [League.PREMIER]: 6,
        [League.MASTER]: 6,
        [League.CHAMPION]: 6,
        [League.ACADEMY]: 6,
        [League.FOUNDATION]: 6
    };
    salaryLookup: Map<League, Map<number, number>> = new Map<League, Map<number, number>>([
        [League.FOUNDATION, new Map<number, number>([
            [1700, 10.5],
            [1650, 10  ],
            [1600, 9.5 ],
            [1550, 9   ],
            [1475, 8.5 ],
            [1400, 8   ],
            [1325, 7.5 ],
            [1275, 7   ],
            [1150, 6.5 ],
            [1000, 6.0 ],
            [800 , 5.5 ],
            [0   , 5   ],
        ])],
        [League.ACADEMY, new Map([
            [1700, 13   ],
            [1625, 12.5 ],
            [1550, 12   ],
            [1475, 11.5 ],
            [1400, 11   ],
            [0   , 10.5 ],
        ])],
        [League.CHAMPION, new Map([
            [1700, 15  ],
            [1600, 14.5],
            [1500, 14  ],
            [1400, 13.5],
            [0   , 13  ],
        ])],
        [League.MASTER, new Map([
            [ 1700, 17   ],
            [ 1600, 16.5 ],
            [ 1500, 16   ],
            [ 1400, 15.5 ],
            [ 0   , 15   ],
        ])],
        [League.PREMIER, new Map([
            [2400, 23],
            [2300, 22.5],
            [2200, 22],
            [2100, 21.5],
            [2000, 21],
            [1900, 20.5],
            [1800, 20],
            [1700, 19.5],
            [1600, 19],
            [1525, 18.5],
            [1450, 18],
            [1375, 17.5],
            [0, 17],
        ])],
        [League.UNKNOWN, new Map([[0, 0]])]
    ])

    getMode(replay: SeriesReplay): Mode {
        if (replay.series.scrim) {
            return replay.series.scrim.mode;
        } else if (replay.series.fixture) {
            return replay.series.mode;
        } else {
            throw new Error("Series does not have a scrim or a fixture!");
        }
    }

    async calculatePlayerElos(replayId: number): Promise<BatchEloData> {
        const replay = await this.srs.getSeriesReplayById(replayId, ['playerCoreStats', 'teamStats', 'series.scrim', 'series.fixture']);
        const participants = replay.playerCoreStats.getItems(false).map(pcs => pcs.player);
        const prevEloDatas = await this.getPreviousEloDatas(participants);
        const coreStats = replay.playerCoreStats.getItems(false);
        const teamStats = replay.teamStats.getItems(false);


        if (replay.series.league === League.UNKNOWN) throw new Error("Cannot calculate ELO for series with unknown league");
        const kFactor = this.getKFactors(replay.series.league, replay.series.fixture !== undefined)

        const eloSumByTeam = this.getEloSumByTeam(coreStats, prevEloDatas);
        const goalDiffByTeam = this.getGoalDiffByTeam(teamStats);
        const mvprSumByTeam = this.getMvprSumsByTeam(coreStats);

        const winner = replay.winningColor;


        const playersPerTeam = this.modeNumberLookup[this.getMode(replay)];
        const probabilityPerTeam = this.getProbabilitiesByTeam(eloSumByTeam, playersPerTeam);

        const output = new Map<number, EloData>();
        for (const coreStat of coreStats) {
            let probMod;
            if (coreStat.color === winner) {
                probMod = 1 - probabilityPerTeam[coreStat.color];
            } else {
                probMod = 0 - probabilityPerTeam[coreStat.color];
            }
            const r = prevEloDatas.get(coreStat.player.id);
            if (!r) throw new Error(`Missing previous elo data for player ${coreStat.player.id} | This should not be possible`);
            const fGd = (Math.log10(Math.abs(goalDiffByTeam[coreStat.color])) + 1);
            const winMod = (coreStat.color === winner ? 1.0 : -1.0);
            // If the team has 0 MVPR, we should default to 1 / numPlayers to avoid dividing by 0
            const mvprP = mvprSumByTeam[coreStat.color] ? (coreStat.mvpr / mvprSumByTeam[coreStat.color]) : 1 / playersPerTeam;
            const newElo = (
                (r.elo) +
                (fGd * kFactor * playersPerTeam) *
                (
                    (probMod) +
                    (winMod * probMod * (mvprP - 1 / playersPerTeam))
                )
            );
            const newEloData = await this.eloDbService.getNewEloData(coreStat, newElo, prevEloDatas, await this.eloDbService.getPlayerChain(coreStat.player.id));
            output.set(coreStat.player.id, newEloData);
            const prevNode = prevEloDatas.get(coreStat.player.id);
            if (!prevNode) throw new Error("This is impossible!");
            prevNode.nextNode = newEloData;
        }
        return output;

    }

    async getPreviousEloDatas(participants: Player[]): Promise<Map<number, EloData>> {
        const prevEloDatas = await participants.reduce<Promise<BatchEloData>>(async (_c, v) => {
            const c = await _c;
            c.set(v.id, await this.eloDbService.getPlayerElo(v.id, false));
            return c;
        }, Promise.resolve(new Map<number, EloData>()));
        return prevEloDatas;
    }

    getEloSumByTeam(coreStats: PlayerStatsCore[], prevEloDatas: Map<number, EloData>): TeamAggregate<number> {
        const eloSumByTeam: TeamAggregate<number> = coreStats.reduce<any>((r: TeamAggregate<number>, v: PlayerStatsCore) => {
            const prevElo = prevEloDatas.get(v.player.id);
            if (!prevElo) throw new Error("Could not find previous Elo Data. This should literally never occur and something is very broken.");
            r[v.color] += prevElo.elo;
            return r;
        }, {[Color.BLUE]: 0, [Color.ORANGE]: 0});
        return eloSumByTeam;
    }

    getGoalDiffByTeam(teamStats: TeamCoreStats[]): TeamAggregate<number> {
        const goalDiffByTeam: TeamAggregate<number> = teamStats.reduce<any>((r: any, v: TeamCoreStats) => {
            r[v.color] = v.goals - v.goals_against;
            return r;
        }, {[Color.BLUE]: 0, [Color.ORANGE]: 0});
        return goalDiffByTeam;
    }

    getMvprSumsByTeam(coreStats: PlayerStatsCore[]): TeamAggregate<number> {
        const mvprSumByTeam: TeamAggregate<number> = coreStats.reduce<TeamAggregate<number>>((r: TeamAggregate<number>, v: PlayerStatsCore) => {
            r[v.color] += v.mvpr;
            return r;
        }, {[Color.BLUE]: 0, [Color.ORANGE]: 0});
        return mvprSumByTeam;
    }

    getProbabilitiesByTeam(eloSumByTeam: TeamAggregate<number>, teamSize: number): TeamAggregate<number> {
        const blueEloAvg = eloSumByTeam[Color.BLUE] / teamSize;
        const orangeEloAvg = eloSumByTeam[Color.ORANGE] / teamSize;
        const bluePow = (orangeEloAvg - blueEloAvg) / 400;
        const blueProb = 1 / (1 + Math.pow(10, bluePow));
        return {
            [Color.BLUE]: blueProb,
            [Color.ORANGE]: 1 - blueProb
        };
    }

    async initializePlayer(playerId: number, initialElo: number): Promise<EloData> {
        const maxChain = await this.eloDbService.getPlayerChain(playerId);

        const newElo = this.eloDbService.getNewElo(playerId, initialElo, maxChain);
        const player = await this.playerService.getPlayerById(playerId, false);
        newElo.league = player.league;
        await this.eloDbService.saveEloData(newElo);
        return newElo;
    }

    getSalaryByEloAndLeague(elo: number, league: League): number {
        if (league === League.UNKNOWN) {
            throw new Error("Cannot lookup salary for unknown league");
        }
        const eloMins = this.salaryLookup.get(league) as Map<number, number>;
        for (const min of eloMins.keys()) {
            if (elo >= min) {
                return eloMins.get(min) as number;
            }
        }
        throw new Error(`Unable to find matching salary for elo ${elo} in league ${league}`);
    }

    async processRankOut(playerId: number, to: League, up: boolean): Promise<EloData> {
        const newElo = up ? 1399 : 1600;
        const newSalary = this.getSalaryByEloAndLeague(newElo, to);
        const playerInput: PlayerInput = {
            league: to,
            salary: newSalary,
            role: Role.NONE
        };
        if (!up) {
            playerInput.team = "Waivers";
        }

        await this.playerService.updatePlayer(playerInput, playerId);
        return await this.initializePlayer(playerId, newElo);
    }

    getKFactors(league: League, isLeagueMatch: boolean): number {
        if(isLeagueMatch && league !== League.UNKNOWN) {
            return (this.leagueKFactors[league] as number);
        } else {
            if (this.scrimKFactors.hasOwnProperty(league) && league !== League.UNKNOWN) {
                return (this.scrimKFactors[league] as number);
            } else {
                throw new Error(`Invalid league "${league}" given. K Factor not available`);
            }
        }
    }
}
