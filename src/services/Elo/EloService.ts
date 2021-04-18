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
import { SyntaxErrorException } from "@mikro-orm/core";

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

    markReplayNcp(replayId: number, isNcp: boolean): Promise<void>;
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
    kFactors = {
        [League.PREMIER]: 10,
        // [League.PREMIER]: 19,
        // [League.PREMIER]: 14,
        [League.MASTER]: 10,
        // [League.MASTER]: 14.5,
        // [League.MASTER]: 14,
        [League.CHAMPION]: 10,
        // [League.CHAMPION]: 13.5,
        // [League.CHAMPION]: 14,
        [League.ACADEMY]: 10,
        // [League.ACADEMY]: 22,
        // [League.ACADEMY]:14,
        [League.FOUNDATION]: 10
        // [League.FOUNDATION]: 24.5,
        // [League.FOUNDATION]: 14,

    };
    salaryLookup: Map<League, Map<number, number>> = new Map<League, Map<number, number>>([
        [League.FOUNDATION, new Map<number, number>([
            [1700, 10.5],
            [1600, 10],
            [1550, 9.5],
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
            [0, 10.5],
        ])],
        [League.CHAMPION, new Map([
            [1700, 15],
            [1600, 14.5],
            [1500, 14],
            [1400, 13.5],
            [0, 13],
        ])],
        [League.MASTER, new Map([
            [1700, 17],
            [1600, 16.5],
            [1500, 16],
            [1400, 15.5],
            [0, 15],
        ])],
        [League.PREMIER, new Map([
            [2000, 21],
            [1900, 20.5],
            [1800, 20],
            [1700, 19.5],
            [1650, 19],
            [1600, 18.5],
            [1500, 18],
            [1400, 17.5],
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
        const replay = await this.srs.getSeriesReplayById(replayId, true);
        const participants = replay.playerCoreStats.getItems().map(pcs => pcs.player);
        const prevEloDatas = await this.getPreviousEloDatas(participants);
        const coreStats = replay.playerCoreStats.getItems();
        const teamStats = replay.teamStats.getItems();


        if (replay.series.league === League.UNKNOWN) throw new Error("Cannot calculate ELO for series with unknown league");
        const kFactor = this.kFactors[replay.series.league];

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
            c.set(v.id, await this.eloDbService.getPlayerElo(v.id));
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

    async markReplayNcp(replayId: number, isNcp: boolean): Promise<void> {
        const replayIds = await this.eloDbService.getConnectedReplayIds(replayId);
        console.log(`Found ${replayIds.length} replays affected by replay ${replayId}`);

        // Set series replay to NCP
        await this.srs.updateSeriesReplay({ncp: isNcp}, replayId);
        console.log(`Set replayId=${replayId} to NCP`);

        // If we are NCPing a replay
        if (isNcp) {
            console.log(`Setting elo_data connected to replay ${replayId} to use elo from their previous nodes`);
            // Set elo connected to this replayId to their previous node elo, removing any affect on elo from this replay
            const batchEloData = await this.eloDbService.getBatchEloDataByReplayId(replayId, ["previousNode"]);
            batchEloData.forEach(ed => {
                if (!ed.previousNode) throw new Error(`Error setting replayId=${replayId} to NCP because related EloData with id=${ed.id} has no previous node.`);
                ed.elo = ed.previousNode.elo;
            });
            await this.eloDbService.saveEloData(batchEloData);
            console.log(`Done setting nodes to previous node elos`);
        }
        // If we are un-NCPing a replay
        else {
            // Recalculate its elo in addition to the elo for all future affected replay
            replayIds.push(replayId);
        }

        // For each replayId
        for (const rId of replayIds) {
            console.log(`Recalculating elos attached to replay ${rId}...`);
            const batchEloData = await this.eloDbService.getBatchEloDataByReplayId(rId);
            const newBatchEloData = await this.calculatePlayerElos(rId);
            
            console.log(`Initial elo_data\n${Array.from(batchEloData.values()).map(ed => `  ${ed.id}\t${ed.player.id}\t${ed.replay.id}`).join("\n")}`);

            // Reassign the elo on each EloData to the new calculated Elo
            // batchEloData.forEach(ed => {
            for (const ed of batchEloData.values()) {
                const newElo = newBatchEloData.get(ed.player.id);
                if (!newElo) throw new Error(`Error reassigning Elo for playerId=${ed.player.id} on replayId=${rId} when marking replayId=${replayId} as ncp=${isNcp}.`);
                console.log(`${ed.id}\t${ed.elo} -> ${newElo.elo}`)
                ed.elo = newElo.elo;
            }
            // });

            console.log(`Modified elo_data\n${Array.from(batchEloData.values()).map(ed => `  ${ed.id}\t${ed.player.id}\t${ed.replay.id}`).join("\n")}`);

            // Save BatchEloData with new elos
            console.log("Saving elos");
            await this.eloDbService.saveEloData(batchEloData);
            console.log(`Done recalculating ${rId}`);
        }
    }
}
