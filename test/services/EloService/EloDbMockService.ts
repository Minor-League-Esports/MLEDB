import {IEloDbService} from "../../../src/services/Elo/EloDbService";
import {EloData} from "../../../src/models/db/EloData/EloData.type";
import {PlayerStatsCore} from "../../../src/models/db/PlayerStatsCore/PlayerStatsCore.type";
import {BatchEloData} from "../../../src/services/Elo/EloService";
import {injectable} from "inversify";

@injectable()
export class EloDbMockService implements IEloDbService {
    mockData = new Map<number, any>([
        [0, {id: 0, elo: 1500, chain: 1}],
        [1, {id: 1, elo: 1500, chain: 1}],
        [2, {id: 2, elo: 1500, chain: 1}],
        [3, {id: 3, elo: 1500, chain: 1}]
    ])

    getNewElo(playerId: number, initialElo: number, maxChain: number): EloData {
        throw new Error("Not Defined yet!");
    }

    async getNewEloData(coreStat: PlayerStatsCore, newElo: number, prevEloDatas: Map<number, EloData>, chain: number): Promise<EloData> {
        return {
            player: coreStat.player,
            replay: coreStat.replay,
            elo: newElo,
            previousNode: prevEloDatas.get(coreStat.player.id),
            chain
        } as EloData;
    }

    async getPlayerChain(): Promise<number> {
        return 1;
    }

    getPlayerElo(playerId: number): Promise<EloData> {
        return this.mockData.get(playerId);
    }

    saveEloData(data: EloData | BatchEloData): Promise<EloData | BatchEloData> {
        throw new Error("Not Defined yet!");
    }

}