import { ISeriesReplayService } from "../../../src/services/SeriesReplay/SeriesReplayService";
import { SeriesReplay } from "../../../src/models/db/SeriesReplay/SeriesReplay.type";
import { injectable } from "inversify";
import { Color } from "../../../src/models/db/Enums/Color";
import { PlayerStatsCore } from "../../../src/models/db/PlayerStatsCore/PlayerStatsCore.type";
import { League } from "../../../src/models/db/Enums/League";
import { Mode } from "../../../src/models/db/Enums/Mode";

@injectable()
export class SeriesReplayMockService implements ISeriesReplayService {
    async createSeriesReplay(): Promise<SeriesReplay> {
        throw new Error("Function Not Implemented");
    }

    async getAllSeriesReplays(): Promise<Array<SeriesReplay>> {
        throw new Error("Function Not Implemented");
    }

    async getSeriesReplayById(): Promise<SeriesReplay> {
        return {
            playerCoreStats: {
                getItems: () =>
                    [
                        {
                            player: { id: 0 },
                            color: Color.BLUE,
                            mvpr: 5.6,
                        },
                        {
                            player: { id: 1 },
                            color: Color.BLUE,
                            mvpr: 2.88333,
                        },
                        {
                            player: { id: 2 },
                            color: Color.ORANGE,
                            mvpr: 7.61667,
                        },
                        {
                            player: { id: 3 },
                            color: Color.ORANGE,
                            mvpr: 4.83333,
                        },
                    ] as Array<PlayerStatsCore>,
            },
            teamStats: {
                getItems: () => [
                    { color: Color.BLUE, goals: 0, goals_against: 2 },
                    { color: Color.ORANGE, goals: 2, goals_against: 0 },
                ],
            },
            series: {
                league: League.ACADEMY,
                scrim: {
                    mode: Mode.DOUBLES,
                },
            },
            winningColor: Color.ORANGE,
        } as SeriesReplay;
    }

    async getSeriesReplays(): Promise<Array<SeriesReplay>> {
        throw new Error("Function Not Implemented");
    }

    updateSeriesReplay(): Promise<SeriesReplay> {
        throw new Error("Function Not Implemented");
    }
}
