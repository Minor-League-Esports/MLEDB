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
import {PlayerStatsCore} from "../../../src/models/db/PlayerStatsCore/PlayerStatsCore.type";

const mockedContainer = new Container();
mockedContainer.bind<IEloService>(TYPES.EloService).to(EloService);
mockedContainer.bind<ISeriesReplayService>(TYPES.SeriesReplayService).to(SeriesReplayMockService);
mockedContainer.bind<IDiscordLogService>(TYPES.DiscordLogService).to(DiscordLogMockService);
mockedContainer.bind<IEloDbService>(TYPES.EloDbService).to(EloDbMockService);

const eloService: IEloService = mockedContainer.get<IEloService>(TYPES.EloService);
const mockedCoreStats = [
    {
        player: {id: 0},
        color: Color.BLUE,
        mvpr: 2
    },
    {
        player: {id: 1},
        color: Color.ORANGE,
        mvpr: 2
    },
    {
        player: {id: 2},
        color: Color.BLUE,
        mvpr: 2
    },
    {
        player: {id: 3},
        color: Color.ORANGE,
        mvpr: 2
    }
] as Array<PlayerStatsCore>;

const mockedEloData = new Map<number, any>([
    [0, {id: 0, elo: 1500, chain: 1}],
    [1, {id: 1, elo: 1500, chain: 1}],
    [2, {id: 2, elo: 1500, chain: 1}],
    [3, {id: 3, elo: 1500, chain: 1}]
]);

describe("EloService", () => {

    describe("getProbabilitiesByTeam", () => {
        it("should return 50/50 for equal Elo Values", () => {
            const probabilities = eloService.getProbabilitiesByTeam({
                [Color.BLUE]: 3000,
                [Color.ORANGE]: 3000
            }, 2);
            assert.deepStrictEqual(probabilities, {[Color.BLUE]: 0.5, [Color.ORANGE]: 0.5});
        });
        it("should return 50/50 for equal nonsensical Elo Values", () => {
            const probabilities = eloService.getProbabilitiesByTeam({
                [Color.BLUE]: 3000000000,
                [Color.ORANGE]: 3000000000
            }, 2);
            assert.deepStrictEqual(probabilities, {[Color.BLUE]: 0.5, [Color.ORANGE]: 0.5});
        });
        it("should always return values that total 1", () => {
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
        it("should return 0.24/1-0.24 within 1e-6", () => {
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
    describe("getEloSumByTeam", () => {
        it("should throw an error if no previous elo data is found", () => {
            const brokenPreviousEloData = new Map<number, any>([
                [0, {id: 0, elo: 1500, chain: 1}],
                [1, {id: 1, elo: 1500, chain: 1}],
                [2, {id: 2, elo: 1500, chain: 1}]
            ]);
            assert.throws(() => {
                eloService.getEloSumByTeam(mockedCoreStats, brokenPreviousEloData);
            });
        });
        it("should return the sum of each players elo (forehead/4head)", () => {
            const sums = eloService.getEloSumByTeam(mockedCoreStats, mockedEloData);
            assert.deepStrictEqual(sums, {[Color.BLUE]: 3000, [Color.ORANGE]: 3000});
        });
    });
    describe("getMvprSumByTeam", () => {
        it("should return the sum of each players mvpr (forehead/4head)", () => {
            const sums = eloService.getMvprSumsByTeam(mockedCoreStats);
            assert.deepStrictEqual(sums, {[Color.BLUE]: 4, [Color.ORANGE]: 4});
        });
    });
    describe("calculatePlayerElos", () => {
        it("should be 0 sum", async ()=>{
            const eloDatas = await eloService.calculatePlayerElos(5);
            let changeSum = 0;
            // eslint-disable-next-line @typescript-eslint/ban-ts-comment
            // @ts-ignore
            for(const eloData of [...eloDatas.values()]) {
                changeSum += (eloData.elo - eloData.previousNode.elo);
            }
            assert.strictEqual(Math.abs(changeSum) < 1e-3, true);

        });
    });

});
