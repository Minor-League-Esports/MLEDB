import "reflect-metadata";
import {EloService, IEloService} from "../../../src/services/Elo/EloService";
import {Container} from "inversify";
import {TYPES} from "../../../src/services/types";
import {SeriesReplayMockService} from "./SeriesReplayMockService";
import {ISeriesReplayService} from "../../../src/services/SeriesReplay/SeriesReplayService";
import {IDiscordLogService} from "../../../src/services/DiscordLog/DiscordLogService";
import {DiscordLogMockService} from "./DiscordLogMockService";
import {Color} from "../../../src/models/db/Enums/Color";
import {describe, it} from "mocha";
import * as assert from "assert";
import {IEloDbService} from "../../../src/services/Elo/EloDbService";
import {EloDbMockService} from "./EloDbMockService";

const mockedContainer = new Container();
mockedContainer.bind<IEloService>(TYPES.EloService).to(EloService);
mockedContainer.bind<ISeriesReplayService>(TYPES.SeriesReplayService).to(SeriesReplayMockService);
mockedContainer.bind<IDiscordLogService>(TYPES.DiscordLogService).to(DiscordLogMockService);
mockedContainer.bind<IEloDbService>(TYPES.EloDbService).to(EloDbMockService);

const eloService: IEloService = mockedContainer.get<IEloService>(TYPES.EloService);

describe("EloService", async () => {

    describe("getProbabilitiesByTeam", async () => {
        it("should return 50/50 for equal Elo Values", async () => {
            const probabilities = eloService.getProbabilitiesByTeam({
                [Color.BLUE]: 3000,
                [Color.ORANGE]: 3000
            }, 2);
            assert.deepStrictEqual(probabilities, {[Color.BLUE]: 0.5, [Color.ORANGE]: 0.5});
        });
        it("should return 50/50 for equal nonsensical Elo Values", async () => {
            const probabilities = eloService.getProbabilitiesByTeam({
                [Color.BLUE]: 3000000000,
                [Color.ORANGE]: 3000000000
            }, 2);
            assert.deepStrictEqual(probabilities, {[Color.BLUE]: 0.5, [Color.ORANGE]: 0.5});
        });
        it("should always return values that total 1", async () => {
            it("should return []/[]", () => {
                const a = 2000 + (Math.random() * 1000), b = 2000 + (Math.random() * 1000);
                const probabilities = eloService.getProbabilitiesByTeam({
                    [Color.BLUE]: a,
                    [Color.ORANGE]: b
                }, 2);
                console.log(a, b);
                assert.deepStrictEqual(probabilities[Color.BLUE] + probabilities[Color.ORANGE], 1);
            });
        });
        it("should return 0.24/1-0.24 within 1e-6", async () => {
            const probabilities = eloService.getProbabilitiesByTeam({
                [Color.BLUE]: 3400,
                [Color.ORANGE]: 3000
            }, 2);
            const blueDiff = probabilities[Color.BLUE] - (1 - 0.2402530734);
            const orangeDiff = probabilities[Color.ORANGE] - 0.2402530734;
            console.log(orangeDiff, blueDiff);

            assert.strictEqual(blueDiff < 1e-6, true);
            assert.strictEqual(orangeDiff < 1e-6, true);
        });

    });
    describe("getEloSumByTeam", async () => {
        const replayService = mockedContainer.get<ISeriesReplayService>(TYPES.SeriesReplayService);
        const mockedCoreStats = (await replayService.getSeriesReplayById(0)).playerCoreStats.getItems();

        it("should throw an error if no previous elo data is found", async () => {
            const brokenPreviousEloData = new Map<number, any>([
                [0, {id: 0, elo: 1500, chain: 1}],
                [1, {id: 1, elo: 1500, chain: 1}],
                [2, {id: 2, elo: 1500, chain: 1}]
            ]);
            assert.throws(() => {
                eloService.getEloSumByTeam(mockedCoreStats, brokenPreviousEloData);
            });
        });
        it("should return the sum of each players elo (forehead/4head)", async () => {
            const mockedEloData = await eloService.getPreviousEloDatas((await replayService.getSeriesReplayById(0)).playerCoreStats.getItems().map(pcs => pcs.player));
            const sums = eloService.getEloSumByTeam(mockedCoreStats, mockedEloData);
            assert.deepStrictEqual(sums, {[Color.BLUE]: 3044, [Color.ORANGE]: 2958});
        });
    });
    describe("getMvprSumByTeam", async () => {
        const mockedCoreStats = (await mockedContainer.get<ISeriesReplayService>(TYPES.SeriesReplayService).getSeriesReplayById(0)).playerCoreStats.getItems();
        it("should return the sum of each players mvpr (forehead/4head)", async () => {
            const sums = eloService.getMvprSumsByTeam(mockedCoreStats);
            assert.deepStrictEqual(sums, {[Color.BLUE]: 8.483329999999999, [Color.ORANGE]: 12.45});
        });
    });
    describe("calculatePlayerElos", async () => {
        it("should be 0 sum", async () => {
            const eloDatas = await eloService.calculatePlayerElos(5);
            let changeSum = 0;
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-ignore
            for (const eloData of [...eloDatas.values()]) {
                changeSum += (eloData.elo - eloData.previousNode.elo);
            }
            assert.strictEqual(Math.abs(changeSum) < 1e-3, true);

        });

        it("should match specific output", async () => {
            const eloDatas = await eloService.calculatePlayerElos(5);
            // console.log([...eloDatas.values()])
            const player1 = (eloDatas.get(0)?.elo ?? 0);
            console.log(player1);
            const player2 = (eloDatas.get(1)?.elo ?? 0);
            console.log(player2);
            const player3 = (eloDatas.get(2)?.elo ?? 0);
            console.log(player3);
            const player4 = (eloDatas.get(3)?.elo ?? 0);
            console.log(player4);
            assert.strictEqual(player1 - 1514 < 1e-3, true);
            assert.strictEqual(player2 - 1466 < 1e-3, true);
            assert.strictEqual(player3 - 1526 < 1e-3, true);
            assert.strictEqual(player4 - 1497 < 1e-3, true);
        });
    });
});
