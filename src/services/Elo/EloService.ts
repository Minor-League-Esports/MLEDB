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
import {ILogService} from "../Log/LogService";
import {IEloDbService} from "./EloDbService";
import {IPlayerService} from "../Player/PlayerService";
import {Role} from "../../models/db/Enums/Role";
import {PlayerInput} from "../../models/db/Player/Player.inputs";
import { ISeriesService } from "../Series/SeriesService";
import { IFranchiseStaffService } from "../FranchiseStaff/FranchiseStaffService";
import { FranchiseStaff } from "../../models/db/Enums/FranchiseStaff";
import { IDiscordHelperService } from "../DiscordHelper/DiscordHelperService";
import { IDateTimeService } from "../DateTime/DateTimeService";
import { add } from "date-fns";
import { Jobs } from "../../jobs/helpers/Jobs";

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

    getEloSumByTeam(coreStats: PlayerStatsCore[], prevEloDatas: Map<number, EloData>): TeamAggregate<number>;

    getGoalDiffByTeam(teamStats: TeamCoreStats[]): TeamAggregate<number>;

    getMvprSumsByTeam(coreStats: PlayerStatsCore[]): TeamAggregate<number>;

    getProbabilitiesByTeam(eloSumByTeam: TeamAggregate<number>, numPlayers: number): TeamAggregate<number>;

    processRankOut(playerId: number, to: League, up: boolean): Promise<EloData>;

    markReplaysNcp(replayId: number[], isNcp: boolean): Promise<string>;

    markSeriesNcp(seriesId: number, isNcp: boolean): Promise<string>;
}

type TeamAggregate<T> = {
    [Color.BLUE]: T,
    [Color.ORANGE]: T
};

@injectable()
export class EloService implements IEloService {
    @inject(TYPES.SeriesService) ss: ISeriesService;
    @inject(TYPES.SeriesReplayService) srs: ISeriesReplayService;
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.EloDbService) eloDbService: IEloDbService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.FranchiseStaffService) franchiseStaffService: IFranchiseStaffService;
    @inject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @inject(TYPES.DateTimeService) dts: IDateTimeService;

    modeNumberLookup = {
        [Mode.SOLO]: 1,
        [Mode.DOUBLES]: 2,
        [Mode.STANDARD]: 3
    };
    kFactors = {
        [League.PREMIER]: 6,
        [League.MASTER]: 6,
        [League.CHAMPION]: 6,
        [League.ACADEMY]: 6,
        [League.FOUNDATION]: 6
    };
    salaryLookup: Map<League, Map<number, number>> = new Map<League, Map<number, number>>([
        [League.FOUNDATION, new Map<number, number>([
            [1700, 10.5],
            [1650, 10],
            [1600, 9.5],
            [1550, 9],
            [1475, 8.5],
            [1400, 8],
            [1325, 7.5],
            [1275, 7],
            [1150, 6.5],
            [1000, 6.0],
            [800, 5.5],
            [0, 5],
        ])],
        [League.ACADEMY, new Map([
            [1700, 13],
            [1625, 12.5],
            [1550, 12],
            [1475, 11.5],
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

    async calculatePlayerElos(replayId: number, forceReplayElo = false): Promise<BatchEloData> {
        const replay = await this.srs.getSeriesReplayById(replayId, ["playerCoreStats", "teamStats", "series.scrim", "series.fixture"]);
        const participants = replay.playerCoreStats.getItems().map(pcs => pcs.player);
        const prevEloDatas = await this.eloDbService.getPreviousEloDatas(participants, forceReplayElo ? replayId : undefined);
        const coreStats = replay.playerCoreStats.getItems(false);
        const teamStats = replay.teamStats.getItems(false);

        if (replay.series.league === League.UNKNOWN) throw new Error("Cannot calculate ELO for series with unknown league");
        const kFactor = this.getKFactors(replay.series.league, replay.series.fixture !== undefined);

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
        const player = await this.playerService.getPlayerById(playerId, ["team"]);
        const highestStaffPosition = await this.franchiseStaffService.getHighestStaffPosition(player.team, player);
        const newElo = up ? 1399 : 1600;
        const newSalary = this.getSalaryByEloAndLeague(newElo, to);
        const playerInput: PlayerInput = {
            league: to,
            salary: newSalary,
            role: Role.NONE
        };

        if (!up){ 
            if ([FranchiseStaff.FRANCHISE_MANAGER, FranchiseStaff.GENERAL_MANAGER, FranchiseStaff.ASSISTANT_GENERAL_MANAGER].includes(highestStaffPosition)) {
                const server = await this.dhs.getMainServer();
                const serverRoles = server.roles.cache;
                if (!serverRoles) throw new Error(`No roles found in server with id=${server.id}`);
                const role = serverRoles.find(role => role.name.toLowerCase() === "restricted fa");
                if (!role) throw new Error(`Couldn't find Restricted FA role in server with id=${server.id}`);

                const endDate: Date = add(this.dts.getPreviousMondayForDate(new Date(), true), {days: +35});
                const msDiff =  endDate.getTime() - new Date().getTime();
                await this.playerService.updatePlayer({suspended: true, role: Role.NONE}, player.id);
                const {RFAQueue} = await import("../../jobs/Queues");
                await RFAQueue.queue.add(Jobs.RFA, {mleid: player.mleid}, {delay: msDiff});

                const member = await server.members.fetch(player.discordId);
                member.roles.add(role);
            }
            else{
                playerInput.team = "Waivers";
            }
        }

        await this.playerService.updatePlayer(playerInput, playerId);
        return await this.initializePlayer(playerId, newElo);
    }

    /**
     * Marks replays as NCP=true/false, and updates the associated Elo of those replays and all connected replays accordingly.
     * "Connected" replays are where replays in which one of the player's in the NCP replay has played. Since the NCP replay will have its elo affects removed,
     * all subsequent replays where those player's played need to be recalculated.
     * @param replayId The replay to mark NCP=true/false.
     * @param isNcp Whether the given replayId should be marked NCP or un-NCP.
     * @returns A string containing status of what was updated.
     */
    async markReplaysNcp(replayIds: number[], isNcp: boolean): Promise<string> {
        // Make sure we are considering replayIds in chronological order
        replayIds.sort();

        const connectedReplayIds = await this.eloDbService.getConnectedReplayIds(replayIds);

        // Set replays to NCP true/false

        for (const replayId of replayIds) {
            await this.srs.updateSeriesReplay({ncp: isNcp}, replayId);
        }

        // If we are NCPing the replays
        if (isNcp) {
            // Set each series replay to NCP true/false
            for (const replayId of replayIds) {

                // Set elo connected to this replayId to their previous node elo, removing any affect on elo from this replay
                const batchEloData = await this.eloDbService.getBatchEloDataByReplayId(replayId, ["previousNode"]);

                for (const ed of batchEloData.values()) {
                    if (!ed.previousNode) throw new Error(`Error setting replayId=${replayId} to NCP because related EloData with id=${ed.id} has no previous node.`);
                    ed.elo = ed.previousNode.elo;
                    await this.eloDbService.updateEloData({elo: ed.previousNode.elo}, ed.id);
                }
            }
        } else { // If we are un-NCPing the replays, include them for recalculation
            connectedReplayIds.unshift(...replayIds);
        }

        // For each connected replayId
        for (const rId of connectedReplayIds) {
            const batchEloData = await this.eloDbService.getBatchEloDataByReplayId(rId);
            const newBatchEloData = await this.calculatePlayerElos(rId, true);

            // Reassign the elo on each EloData to the new calculated Elo
            for (const ed of batchEloData.values()) {
                const newElo = newBatchEloData.get(ed.player.id);
                if (!newElo) throw new Error(`Error reassigning Elo for playerId=${ed.player.id} on replayId=${rId} when marking replayIds=[${replayIds.join(", ")}] as ncp=${isNcp}.`);
                await this.eloDbService.updateEloData({elo: newElo.elo}, ed.id);
            }
        }

        return `\`${
            replayIds.length === 1
                ? `replayId=${replayIds[0]}`
                : `replayIds=[${replayIds.join(", ")}]`
        }\` successfully marked \`ncp=${isNcp}\` with updated elo, and **${isNcp ? connectedReplayIds.length : connectedReplayIds.length - 1}** connected replays had their elo updated.`;
    }

    async markSeriesNcp(seriesId: number, isNcp: boolean): Promise<string> {
        const series = await this.ss.getSeriesById(seriesId);
        if((series.fullNcp && isNcp) || (!series.fullNcp && !isNcp)) {
            // Skip, nothing to do here.
            return `\`replayId=${seriesId}\` is already marked as \`ncp=${series.fullNcp}\`, no action to take.`;
        }

        // Set series replay to NCP
        await this.ss.updateSeries({fullNcp: isNcp}, seriesId);

        // Update each series replay to NCP
        const seriesReplays = await this.srs.getSeriesReplays({series: {id: seriesId}}, false);
        const replayIds = seriesReplays.map(seriesReplay => seriesReplay.id);
        await this.markReplaysNcp(replayIds, isNcp);

        return `\`seriesId=${seriesId}\` successfully marked \`fullNcp=${isNcp}\` with updated elo, and all connected replays had their elo updated.`;
    }
    
    getKFactors(league: League, isLeagueMatch: boolean): number {
        if (isLeagueMatch && league !== League.UNKNOWN) {
            return (this.kFactors[league] as number) * 2;
        } else if (this.kFactors.hasOwnProperty(league) && league !== League.UNKNOWN) {
            return (this.kFactors[league] as number);
        } else {
            throw new Error(`Invalid league "${league}" given. K Factor not available`);
        }
        
    }
}
