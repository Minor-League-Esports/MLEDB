import { inject, injectable } from "inversify";
import { TYPES } from "../types";
import { EloData } from "../../models/db/EloData/EloData.type";
import { ISeriesReplayService } from "../SeriesReplay/SeriesReplayService";
import { Color } from "../../models/db/Enums/Color";
import { PlayerStatsCore } from "../../models/db/PlayerStatsCore/PlayerStatsCore.type";
import { TeamCoreStats } from "../../models/db/TeamCoreStats/TeamCoreStats.type";
import { Mode } from "../../models/db/Enums/Mode";
import { SeriesReplay } from "../../models/db/SeriesReplay/SeriesReplay.type";
import { League } from "../../models/db/Enums/League";
import { ILogService } from "../Log/LogService";
import { IEloDbService } from "./EloDbService";
import { IPlayerService } from "../Player/PlayerService";
import { Role } from "../../models/db/Enums/Role";
import { PlayerInput } from "../../models/db/Player/Player.inputs";
import { ISeriesService } from "../Series/SeriesService";
import { Team } from "../../models/db/Team/Team.type";
import { IProgressBarServiceService } from "../ProgressBarService/ProgressBarServiceService";
import { IColorService as IColorService } from "../ColorService/ColorServiceService";
import { ITeamService } from "../Team/TeamService";
import { throttle } from "lodash";
import { Emojis } from "../../models/db/Enums/Emojis";
import { Message } from "discord.js";
import { IFranchiseStaffService } from "../FranchiseStaff/FranchiseStaffService";
import { FranchiseStaff } from "../../models/db/Enums/FranchiseStaff";
import { IDiscordHelperService } from "../DiscordHelper/DiscordHelperService";
import { IDateTimeService } from "../DateTime/DateTimeService";
import { add } from "date-fns";
import { Jobs } from "../../jobs/helpers/Jobs";
import { Fixture } from "../../models/db/Fixture/Fixture.type";
import { Series } from "../../models/db/Series/Series.type";

export type BatchEloData = Map<number, EloData>;

const PROGRESS_BAR_LENGTH = 20;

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

    markReplaysNcp(
        replayId: number[],
        isNcp: boolean,
        progressMessage: Message,
        winningTeam?: Team
    ): Promise<string | undefined>;

    markSeriesNcp(
        seriesId: number,
        isNcp: boolean,
        progressMessage: Message,
        seriesType: SeriesType,
        winningTeam?: Team,
        numReplays?: number
    ): Promise<string | undefined>;
}

type TeamAggregate<T> = {
    [Color.BLUE]: T;
    [Color.ORANGE]: T;
};

@injectable()
export class EloService implements IEloService {
    @inject(TYPES.SeriesService) ss: ISeriesService;
    @inject(TYPES.SeriesReplayService) srs: ISeriesReplayService;
    @inject(TYPES.LogService) ls: ILogService;
    @inject(TYPES.EloDbService) eloDbService: IEloDbService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.ProgressBarServiceService) pbs: IProgressBarServiceService;
    @inject(TYPES.ColorService) cs: IColorService;
    @inject(TYPES.TeamService) ts: ITeamService;
    @inject(TYPES.FranchiseStaffService)
    franchiseStaffService: IFranchiseStaffService;
    @inject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @inject(TYPES.DateTimeService) dts: IDateTimeService;

    modeNumberLookup = {
        [Mode.SOLO]: 1,
        [Mode.DOUBLES]: 2,
        [Mode.STANDARD]: 3,
    };
    kFactors = {
        [League.PREMIER]: 6,
        [League.MASTER]: 6,
        [League.CHAMPION]: 6,
        [League.ACADEMY]: 6,
        [League.FOUNDATION]: 6,
    };
    salaryLookup: Map<League, Map<number, number>> = new Map<League, Map<number, number>>([
        [
            League.FOUNDATION,
            new Map<number, number>([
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
            ]),
        ],
        [
            League.ACADEMY,
            new Map([
                [1700, 13],
                [1625, 12.5],
                [1550, 12],
                [1475, 11.5],
                [1400, 11],
                [0, 10.5],
            ]),
        ],
        [
            League.CHAMPION,
            new Map([
                [1700, 15],
                [1600, 14.5],
                [1500, 14],
                [1400, 13.5],
                [0, 13],
            ]),
        ],
        [
            League.MASTER,
            new Map([
                [1700, 17],
                [1600, 16.5],
                [1500, 16],
                [1400, 15.5],
                [0, 15],
            ]),
        ],
        [
            League.PREMIER,
            new Map([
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
            ]),
        ],
        [League.UNKNOWN, new Map([[0, 0]])],
    ]);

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
        const replay = await this.srs.getSeriesReplayById(replayId, [
            "playerCoreStats",
            "teamStats",
            "series.scrim",
            "series.fixture",
        ]);
        const participants = replay.playerCoreStats.getItems().map(pcs => pcs.player);
        const prevEloDatas = await this.eloDbService.getPreviousEloDatas(
            participants,
            forceReplayElo ? replayId : undefined
        );
        const coreStats = replay.playerCoreStats.getItems(false);
        const teamStats = replay.teamStats.getItems(false);

        if (replay.series.league === League.UNKNOWN)
            throw new Error("Cannot calculate ELO for series with unknown league");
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
            if (!r)
                throw new Error(
                    `Missing previous elo data for player ${coreStat.player.id} | This should not be possible`
                );
            const fGd = Math.log10(Math.abs(goalDiffByTeam[coreStat.color])) + 1;
            const winMod = coreStat.color === winner ? 1.0 : -1.0;
            // If the team has 0 MVPR, we should default to 1 / numPlayers to avoid dividing by 0
            const mvprP = mvprSumByTeam[coreStat.color]
                ? coreStat.mvpr / mvprSumByTeam[coreStat.color]
                : 1 / playersPerTeam;
            const newElo =
                r.elo + fGd * kFactor * playersPerTeam * (probMod + winMod * probMod * (mvprP - 1 / playersPerTeam));
            const newEloData = await this.eloDbService.getNewEloData(
                coreStat,
                newElo,
                prevEloDatas,
                await this.eloDbService.getPlayerChain(coreStat.player.id)
            );
            output.set(coreStat.player.id, newEloData);
            const prevNode = prevEloDatas.get(coreStat.player.id);
            if (!prevNode) throw new Error("This is impossible!");
            prevNode.nextNode = newEloData;
        }
        return output;
    }

    getEloSumByTeam(coreStats: PlayerStatsCore[], prevEloDatas: Map<number, EloData>): TeamAggregate<number> {
        const eloSumByTeam: TeamAggregate<number> = coreStats.reduce<any>(
            (r: TeamAggregate<number>, v: PlayerStatsCore) => {
                const prevElo = prevEloDatas.get(v.player.id);
                if (!prevElo)
                    throw new Error(
                        "Could not find previous Elo Data. This should literally never occur and something is very broken."
                    );
                r[v.color] += prevElo.elo;
                return r;
            },
            { [Color.BLUE]: 0, [Color.ORANGE]: 0 }
        );
        return eloSumByTeam;
    }

    getGoalDiffByTeam(teamStats: TeamCoreStats[]): TeamAggregate<number> {
        const goalDiffByTeam: TeamAggregate<number> = teamStats.reduce<any>(
            (r: any, v: TeamCoreStats) => {
                r[v.color] = v.goals - v.goals_against;
                return r;
            },
            { [Color.BLUE]: 0, [Color.ORANGE]: 0 }
        );
        return goalDiffByTeam;
    }

    getMvprSumsByTeam(coreStats: PlayerStatsCore[]): TeamAggregate<number> {
        const mvprSumByTeam: TeamAggregate<number> = coreStats.reduce<TeamAggregate<number>>(
            (r: TeamAggregate<number>, v: PlayerStatsCore) => {
                r[v.color] += v.mvpr;
                return r;
            },
            { [Color.BLUE]: 0, [Color.ORANGE]: 0 }
        );
        return mvprSumByTeam;
    }

    getProbabilitiesByTeam(eloSumByTeam: TeamAggregate<number>, teamSize: number): TeamAggregate<number> {
        const blueEloAvg = eloSumByTeam[Color.BLUE] / teamSize;
        const orangeEloAvg = eloSumByTeam[Color.ORANGE] / teamSize;
        const bluePow = (orangeEloAvg - blueEloAvg) / 400;
        const blueProb = 1 / (1 + Math.pow(10, bluePow));
        return {
            [Color.BLUE]: blueProb,
            [Color.ORANGE]: 1 - blueProb,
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
            role: Role.NONE,
        };

        if (!up) {
            if (
                [
                    FranchiseStaff.FRANCHISE_MANAGER,
                    FranchiseStaff.GENERAL_MANAGER,
                    FranchiseStaff.ASSISTANT_GENERAL_MANAGER,
                ].includes(highestStaffPosition)
            ) {
                const server = await this.dhs.getMainServer();
                const serverRoles = server.roles.cache;
                if (!serverRoles) throw new Error(`No roles found in server with id=${server.id}`);
                const role = serverRoles.find(role => role.name.toLowerCase() === "restricted fa");
                if (!role) throw new Error(`Couldn't find Restricted FA role in server with id=${server.id}`);

                const endDate: Date = add(this.dts.getPreviousMondayForDate(new Date(), true), { days: +35 });
                const msDiff = endDate.getTime() - new Date().getTime();
                await this.playerService.updatePlayer({ suspended: true, role: Role.NONE }, player.id);
                const { RFAQueue } = await import("../../jobs/Queues");
                await RFAQueue.queue.add(Jobs.RFA, { mleid: player.mleid }, { delay: msDiff });

                const member = await server.members.fetch(player.discordId);
                member.roles.add(role);
            } else {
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
    async markReplaysNcp(
        replayIds: number[],
        isNcp: boolean,
        progressMessage: Message,
        winningTeam?: Team
    ): Promise<string | undefined> {
        const r = Math.floor(Math.random() * 10000);
        this.ls.debug(
            `(${r}) begin markReplaysNcp: replayIds=${replayIds}, isNcp=${isNcp}, winningTeam=${winningTeam}`
        );

        // Winning team must be specified if NCPing replays
        if (isNcp && !winningTeam) return;

        // Make sure we are considering replayIds in chronological order
        replayIds.sort();

        // Gather replays
        const replayPromises = replayIds.map(rId => this.srs.getSeriesReplayById(rId, ["teamStats"]));
        const replays = await Promise.all(replayPromises);

        // Check to make sure the winning team played in each replay
        if (winningTeam) {
            for (const replay of replays) {
                if (replay.isDummy) continue; // Don't need to check dummy replays
                const teamsInReplay = (await replay.teamStats.loadItems()).map(tcs => tcs.team);
                if (!teamsInReplay.includes(winningTeam)) {
                    await progressMessage.edit(
                        `The team \`${winningTeam.name}\` did not play in replay with id \`${
                            replay.id
                        }\` (${teamsInReplay
                            .map(t => t?.name)
                            .join(
                                " v. "
                            )}), and therefore cannot be marked as the winner of this NCP. Cancelling process with no action taken.`
                    );
                    this.ls.warn(
                        `Could not find team=${winningTeam.name} on replay with id=${replay.id}, cannot mark as NCP`
                    );
                    throw new Error(
                        `Could not find team=${winningTeam.name} on replay with id=${replay.id}, cannot mark as NCP`
                    );
                }
            }
        }

        // Set replays to NCP true/false and update winning team/color
        for (const replay of replays) {
            let newWinningTeam: Team | undefined;
            let newWinningColor: (Color | null) | undefined;

            // Handle NCPing/Un-NCPing with non-dummy/dummy replays
            if (isNcp) {
                // Set winningTeam to newWinningTeam
                newWinningTeam = winningTeam ?? (await this.ts.getTeamByName("FA"));
                if (!replay.isDummy) {
                    // Set winningColor depending on previous/new winningTeam
                    newWinningColor =
                        winningTeam === replay.winningTeam
                            ? replay.winningColor
                            : this.cs.getOtherColor(replay.winningColor);
                } else {
                    // Set winningColor to null
                    newWinningColor = null;
                }
            } else {
                if (!replay.isDummy) {
                    // Set winningTeam based on goals scored
                    const winningTeam = (await replay.teamStats.loadItems()).find(
                        tcs => tcs.goals > tcs.goals_against
                    )?.team;
                    if (!winningTeam)
                        throw new Error(`Could not find winning team when un-NCPing replay with id=${replay.id}`);
                    newWinningTeam = winningTeam;

                    // Set winningColor depending on previous/new winningTeam
                    newWinningColor =
                        winningTeam === replay.winningTeam
                            ? replay.winningColor
                            : this.cs.getOtherColor(replay.winningColor);
                }
            }

            // If Un-NCPing a dummy replay, just delete it
            if (!isNcp && replay.isDummy) {
                await this.srs.deleteSeriesReplay(replay.id);
            } else {
                await this.srs.updateSeriesReplay(
                    {
                        ncp: isNcp,
                        winningTeam: newWinningTeam,
                        winningColor: newWinningColor,
                    },
                    replay.id
                );
            }
        }
        await progressMessage.edit(`Set replay(s) to \`ncp=${isNcp}\`\nFinding connected replays...`);

        const connectedReplayIds = await this.eloDbService.getConnectedReplayIds(replayIds);
        await progressMessage.edit(`Found ${connectedReplayIds.length} connected replays...`);
        await this.ls.debug(`(${r}) Found ${connectedReplayIds.length} connected replays...`);

        // If we are NCPing the replays
        if (isNcp) {
            // Set each series replay to NCP true/false
            for (const replay of replays) {
                if (replay.isDummy) continue;

                // Set elo connected to this replayId to their previous node elo, removing any affect on elo from this replay
                const batchEloData = await this.eloDbService.getBatchEloDataByReplayId(replay.id, ["previousNode"]);

                for (const ed of batchEloData.values()) {
                    if (!ed.previousNode)
                        throw new Error(
                            `Error setting replayId=${replay.id} to NCP because related EloData with id=${ed.id} has no previous node.`
                        );
                    ed.elo = ed.previousNode.elo;
                    await this.eloDbService.updateEloData({ elo: ed.previousNode.elo }, ed.id);
                }
            }
        } else {
            // If we are un-NCPing the replays, include them for recalculation
            const nonDummyIds = replays.filter(r => !r.isDummy).map(r => r.id);
            connectedReplayIds.unshift(...nonDummyIds);
        }

        // Only edit progressMessage every 5 seconds
        const startTime = new Date(Date.now());
        const updateProgressBar = throttle(
            (i: number) =>
                progressMessage.edit(
                    `Processing connected replays...${this.pbs.progressBar(
                        i,
                        connectedReplayIds.length,
                        PROGRESS_BAR_LENGTH,
                        startTime
                    )}`
                ),
            5000,
            { leading: true }
        );

        updateProgressBar(0);
        await progressMessage.react(Emojis.LOADING);
        this.ls.debug(`(${r}) Processing connected replays...`);

        // For each connected replayId
        for (let i = 0; i < connectedReplayIds.length; i++) {
            const rId = connectedReplayIds[i];
            this.ls.debug(`(${r}) Processing replayId=${rId}...`);

            const batchEloData = await this.eloDbService.getBatchEloDataByReplayId(rId);
            const newBatchEloData = await this.calculatePlayerElos(rId, true);

            // Reassign the elo on each EloData to the new calculated Elo
            for (const ed of batchEloData.values()) {
                const newElo = newBatchEloData.get(ed.player.id);
                if (!newElo)
                    throw new Error(
                        `Error reassigning Elo for playerId=${
                            ed.player.id
                        } on replayId=${rId} when marking replayIds=[${replayIds.join(", ")}] as ncp=${isNcp}.`
                    );
                await this.eloDbService.updateEloData({ elo: newElo.elo }, ed.id);
            }

            updateProgressBar(i);
        }

        // Cancel remaining progressBar updates
        updateProgressBar.cancel();

        // Show full progress bar with "Done"
        await progressMessage.reactions.removeAll();
        progressMessage.edit(
            `${this.pbs.progressBar(
                connectedReplayIds.length - 1,
                connectedReplayIds.length,
                PROGRESS_BAR_LENGTH,
                startTime
            )}Done.`
        );

        this.ls.debug(`(${r}) end markReplaysNcp`);

        return `\`${
            replayIds.length === 1 ? `replayId=${replayIds[0]}` : `replayIds=[${replayIds.join(", ")}]`
        }\` successfully marked \`ncp=${isNcp}\`, ${
            winningTeam ? `\`winningTeam=${winningTeam.name}\`` : ""
        } with updated elo, and all connected replays had their elo updated.`;
    }

    /**
     * Marks a series (with either a fixture or scrim) as full_ncp=true/false, marks all associated replays as ncp=true, and updates the associated Elo of those replays and all connected replays accordingly.
     * "Connected" replays are where replays in which one of the player's in the NCP replay has played. Since the NCP replay will have its elo affects removed,
     * all subsequent replays where those player's played need to be recalculated.
     * @param seriesId The series to mark full_ncp=true/false.
     * @param isNcp Whether the given replayId should be marked NCP or un-NCP.
     * @param progressMessage A message to update with the progress of the NCP processing.
     * @param seriesType Whether the series is a fixture or scrim series, used for input validation and for difference in actions between fixtures/scrims.
     * @param winningTeam The team that should win the NCP. Required if seriesType=Fixture and isNcp=true.
     * @param numReplays The number of replays that should be in the series. Optional. Used to add dummy replays in place of replays that weren't submitted for some reason.
     * @returns A string containing a summary of the actions that took place when the processing has completed.
     */
    async markSeriesNcp(
        seriesId: number,
        isNcp: boolean,
        progressMessage: Message,
        seriesType: SeriesType,
        winningTeam?: Team,
        numReplays?: number
    ): Promise<string | undefined> {
        const r = Math.floor(Math.random() * 10000);
        this.ls.debug(`(${r}) begin markSeriesNcp: seriesId=${seriesId}, isNcp=${isNcp}, winningTeam=${winningTeam}`);

        const series = await this.ss.getSeriesById(seriesId, ["fixture.home", "fixture.away"]);

        if (seriesType === SeriesType.Fixture) {
            if (!series.fixture) {
                await progressMessage.edit(
                    `Error: series with id=\`${seriesId}\` has no associated fixture. If this is a scrim, please use \`!ncpScrim\` or \`!unNcpScrim\`. If this actually is a league play series, ping Bot Team.`
                );
                return;
            }

            // Winning team must be specified if NCPing replays
            if (isNcp && !winningTeam) {
                await progressMessage.edit(
                    `When NCPing a series associated with a fixture, you must specify a winningTeam`
                );
                return;
            }

            // Check to make sure the winning team played in the series/fixture
            if (winningTeam && series.fixture.home !== winningTeam && series.fixture.away !== winningTeam) {
                await progressMessage.edit(
                    `The team \`${winningTeam?.name}\` did not play in series with id \`${series.id}\` (${series.fixture.away.name} v. ${series.fixture.home.name}), and therefore cannot be marked as the winner of this NCP. Cancelling process with no action taken.`
                );
                return;
            }
        } else if (seriesType === SeriesType.Scrim) {
            if (!series.scrim) {
                await progressMessage.edit(
                    `Error: series with id=\`${seriesId}\` has no associated scrim. If this is a league play series, please use \`!ncpSeries\` or \`!unNcpSeries\`. If this actually is a scrim, ping Bot Team.`
                );
                return;
            }
            winningTeam = await this.ts.resolveTeam("FA");
        } else {
            throw new Error();
        }

        const seriesReplays = await this.srs.getSeriesReplays({ series: { id: seriesId } }, false);

        // Add dummy replays
        let dummiesNeeded;
        if (numReplays) {
            dummiesNeeded = numReplays - seriesReplays.length;
            for (let i = 0; i < dummiesNeeded; i++) {
                await this.srs.createDummySeriesReplay(seriesId);
            }
        }

        // Set series to Full NCP and set winning team
        await this.ss.updateSeries({ fullNcp: isNcp }, seriesId);
        await progressMessage.edit(`Set series to \`fullNcp=${isNcp}\`...`);

        // Update each series replay (including any dummies) to NCP
        const seriesReplaysWithDummies = await this.srs.getSeriesReplays({ series: { id: seriesId } }, false);
        const replayIds = seriesReplaysWithDummies.map(seriesReplay => seriesReplay.id);
        await progressMessage.edit(`Marking series replays as \`ncp=${isNcp}\`...`);
        await this.markReplaysNcp(replayIds, isNcp, progressMessage, winningTeam);

        this.ls.debug(`(${r}) end markSeriesNcp`);

        const seriesTypeStr =
            seriesType === SeriesType.Fixture ? "fixture" : seriesType === SeriesType.Scrim ? "scrim" : null;
        return `\`seriesId=${seriesId}\` ${
            seriesTypeStr ? `(${seriesTypeStr})` : ""
        } successfully marked \`fullNcp=${isNcp}\` with updated elo, and all connected replays had their elo updated.${
            numReplays && dummiesNeeded ? ` **${dummiesNeeded} dummy replay(s)** were added to the series.` : ""
        }`;
    }

    getKFactors(league: League, isLeagueMatch: boolean): number {
        if (isLeagueMatch && league !== League.UNKNOWN) {
            return (this.kFactors[league] as number) * 2;
        } else if (this.kFactors.hasOwnProperty(league) && league !== League.UNKNOWN) {
            return this.kFactors[league] as number;
        } else {
            throw new Error(`Invalid league "${league}" given. K Factor not available`);
        }
    }
}

export enum SeriesType {
    Fixture,
    Scrim,
}
