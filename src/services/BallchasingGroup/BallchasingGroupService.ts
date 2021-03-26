import { injectable } from "inversify";
import { League } from "../../models/db/Enums/League";
import { Mode } from "../../models/db/Enums/Mode";
import { Series } from "../../models/db/Series/Series.type";

export interface IBallchasingService {

    getSeasonFolder(seasonNumber: number): Promise<string>;

    getMatchFolder(matchId: number): Promise<string>;

    getFixtureFolder(fixtureId: number): Promise<string>;
    
    getSeriesFolder(series: Series): Promise<string>;

}

@injectable()
export class BallChasingService implements IBallchasingService {

    async getSeasonFolder(seasonNumber: number): Promise<string> {
        return "";
    }

    async getMatchFolder(matchId: number): Promise<string> {
        return "";
    }

    async getFixtureFolder(fixtureId: number): Promise<string> {
        return "";
    }

    async getFixtureLeagueFolder(fixtureId: number, league: League): Promise<string> {
        return "";
    }

    async getFixtureLeagueModeFolder(fixtureId: number, league: League, mode: Mode): Promise<string> {
        return "";
    }

    async getSeriesFolder(series: Series): Promise<string> {
        if (!series.fixture) throw new Error();
        return await this.getFixtureLeagueModeFolder(series.fixture?.id, series.league, series.mode);
    }
}