import { IEloDbService } from "../../../src/services/Elo/EloDbService";
import { EloData } from "../../../src/models/db/EloData/EloData.type";
import { PlayerStatsCore } from "../../../src/models/db/PlayerStatsCore/PlayerStatsCore.type";
import { BatchEloData } from "../../../src/services/Elo/EloService";
import { injectable } from "inversify";
import { EntityData, Populate } from "@mikro-orm/core";

@injectable()
export class EloDbMockService implements IEloDbService {
    updateEloData(): Promise<EloData> {
        throw new Error("Method not implemented.");
    }
    getBatchEloDataByReplayId(): Promise<BatchEloData> {
        throw new Error("Method not implemented.");
    }
    getConnectedReplayIds(): Promise<number[]> {
        throw new Error("Method not implemented.");
    }

    getMinMaxEloDataForPlayer(playerId: number): Promise<{ min: EloData; max: EloData }> {
        console.log("ELO DB MOCK SERVICE" + [playerId]);
        throw new Error("Method not implemented.");
    }
    getRankOutEligiblePlayerIds(): Promise<number[]> {
        throw new Error("Method not implemented.");
    }
    mockData = new Map<number, any>([
        [0, { id: 0, elo: 1541, chain: 1 }],
        [1, { id: 1, elo: 1503, chain: 1 }],
        [2, { id: 2, elo: 1490, chain: 1 }],
        [3, { id: 3, elo: 1468, chain: 1 }],
    ]);

    getNewElo(playerId: number, initialElo: number, maxChain: number): EloData {
        console.log("ELO DB MOCK SERVICE" + [playerId, initialElo, maxChain]);
        throw new Error("Not Defined yet!");
    }

    async getNewEloData(
        coreStat: PlayerStatsCore,
        newElo: number,
        prevEloDatas: Map<number, EloData>,
        chain: number
    ): Promise<EloData> {
        return {
            player: coreStat.player,
            replay: coreStat.replay,
            elo: newElo,
            previousNode: prevEloDatas.get(coreStat.player.id),
            chain,
        } as EloData;
    }

    async getPlayerChain(): Promise<number> {
        return 1;
    }

    getPlayerElo(playerId: number): Promise<EloData> {
        return this.mockData.get(playerId);
    }

    saveEloData(data: EloData | BatchEloData): Promise<EloData | BatchEloData> {
        console.log("ELO DB MOCK SERVICE" + [data]);
        throw new Error("Not Defined yet!");
    }

    getEffectiveEloAndPlayerIdForPlayersWithEloInPeriod(
        period: Date = new Date().getTime() - 604800000
    ): Promise<[number, number][]> {
        throw new Error("Function not implemented");
    }
}
