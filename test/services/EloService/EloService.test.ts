import "reflect-metadata";
import { EloService, IEloService } from "../../../src/services/Elo/EloService";
import { Container } from "inversify";
import { TYPES } from "../../../src/services/types";
import { SeriesReplayMockService } from "./SeriesReplayMockService";
import { ISeriesReplayService } from "../../../src/services/SeriesReplay/SeriesReplayService";
import { ILogService } from "../../../src/services/Log/LogService";
import { DiscordLogMockService } from "./DiscordLogMockService";
import { Color } from "../../../src/models/db/Enums/Color";
import { IEloDbService } from "../../../src/services/Elo/EloDbService";
import { EloDbMockService } from "./EloDbMockService";
import { IPlayerService } from "../../../src/services/Player/PlayerService";
import { MockPlayerService } from "./MockPlayerService";
import { PlayerStatsCore } from "../../../src/models/db/PlayerStatsCore/PlayerStatsCore.type";

const mockedContainer = new Container();
mockedContainer.bind<IEloService>(TYPES.EloService).to(EloService);
mockedContainer.bind<ISeriesReplayService>(TYPES.SeriesReplayService).to(SeriesReplayMockService);
mockedContainer.bind<ILogService>(TYPES.LogService).to(DiscordLogMockService);
mockedContainer.bind<IEloDbService>(TYPES.EloDbService).to(EloDbMockService);
mockedContainer.bind<IPlayerService>(TYPES.PlayerService).to(MockPlayerService);

const eloService: IEloService = mockedContainer.get<IEloService>(TYPES.EloService);

describe("EloService", () => {
    describe("getProbabilitiesByTeam", () => {
        it("should return 50/50 for equal Elo Values", async () => {
            const probabilities = eloService.getProbabilitiesByTeam(
                {
                    [Color.BLUE]: 3000,
                    [Color.ORANGE]: 3000,
                },
                2
            );

            expect(probabilities).toEqual({
                [Color.BLUE]: 0.5,
                [Color.ORANGE]: 0.5,
            });
        });

        it("should return 50/50 for equal nonsensical Elo Values", async () => {
            const probabilities = eloService.getProbabilitiesByTeam(
                {
                    [Color.BLUE]: 3000000000,
                    [Color.ORANGE]: 3000000000,
                },
                2
            );

            expect(probabilities).toEqual({
                [Color.BLUE]: 0.5,
                [Color.ORANGE]: 0.5,
            });
        });

        it("should always return values that total 1", async () => {
            const a = 2000 + Math.random() * 1000,
                b = 2000 + Math.random() * 1000;
            const probabilities = eloService.getProbabilitiesByTeam(
                {
                    [Color.BLUE]: a,
                    [Color.ORANGE]: b,
                },
                2
            );

            const probabilitySum = probabilities[Color.BLUE] + probabilities[Color.ORANGE];
            expect(probabilitySum).toEqual(1);
        });

        it("should return 0.24/1-0.24 within 1e-6", async () => {
            const probabilities = eloService.getProbabilitiesByTeam(
                {
                    [Color.BLUE]: 3400,
                    [Color.ORANGE]: 3000,
                },
                2
            );
            const blueDiff = probabilities[Color.BLUE] - (1 - 0.2402530734);
            const orangeDiff = probabilities[Color.ORANGE] - 0.2402530734;

            expect(blueDiff).toBeCloseTo(0, 6);
            expect(orangeDiff).toBeCloseTo(0, 6);
        });
    });

    describe("getEloSumByTeam", () => {
        const replayService = mockedContainer.get<ISeriesReplayService>(TYPES.SeriesReplayService);
        let mockedCoreStats: PlayerStatsCore[];

        beforeEach(async () => {
            mockedCoreStats = (await replayService.getSeriesReplayById(0)).playerCoreStats.getItems();
        });

        it("should throw an error if no previous elo data is found", async () => {
            const brokenPreviousEloData = new Map<number, any>([
                [0, { id: 0, elo: 1500, chain: 1 }],
                [1, { id: 1, elo: 1500, chain: 1 }],
                [2, { id: 2, elo: 1500, chain: 1 }],
            ]);

            expect(() => {
                eloService.getEloSumByTeam(mockedCoreStats, brokenPreviousEloData);
            }).toThrow();
        });

        it("should return the sum of each players elo (forehead/4head)", async () => {
            const mockedEloData = await eloService.getPreviousEloDatas(
                (await replayService.getSeriesReplayById(0)).playerCoreStats.getItems().map(pcs => pcs.player)
            );
            const sums = eloService.getEloSumByTeam(mockedCoreStats, mockedEloData);

            expect({ [Color.BLUE]: 3044, [Color.ORANGE]: 2958 }).toEqual(sums);
        });
    });

    describe("getMvprSumByTeam", () => {
        let mockedCoreStats: PlayerStatsCore[];

        beforeEach(async () => {
            mockedCoreStats = (
                await mockedContainer.get<ISeriesReplayService>(TYPES.SeriesReplayService).getSeriesReplayById(0)
            ).playerCoreStats.getItems();
        });

        it("should return the sum of each players mvpr (forehead/4head)", async () => {
            const sums = eloService.getMvprSumsByTeam(mockedCoreStats);

            expect({
                [Color.BLUE]: 8.483329999999999,
                [Color.ORANGE]: 12.45,
            }).toEqual(sums);
        });
    });

    describe("calculatePlayerElos", () => {
        it("should be 0 sum", async () => {
            const eloDatas = await eloService.calculatePlayerElos(5);
            let changeSum = 0;

            for (const eloData of [...eloDatas.values()]) {
                if (!eloData.previousNode) fail();
                changeSum += eloData.elo - eloData.previousNode.elo;
            }

            expect(changeSum).toBeCloseTo(0, 3);
        });

        it("should match specific output", async () => {
            const eloDatas = await eloService.calculatePlayerElos(5);
            const player1 = eloDatas.get(0)?.elo ?? 0;
            const player2 = eloDatas.get(1)?.elo ?? 0;
            const player3 = eloDatas.get(2)?.elo ?? 0;
            const player4 = eloDatas.get(3)?.elo ?? 0;

            expect(player1).toBeCloseTo(1528.727365, 3);
            expect(player2).toBeCloseTo(1486.047966, 3);
            expect(player3).toBeCloseTo(1506.245712, 3);
            expect(player4).toBeCloseTo(1480.978957, 3);
        });
    });
});
