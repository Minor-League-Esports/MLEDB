import { injectable } from "inversify";
import { Fixture } from "../../models/db/Fixture/Fixture.type";
import { Match } from "../../models/db/Match/Match.type";
import { Series } from "../../models/db/Series/Series.type";

export interface IBallchasingService {

}

@injectable()
export class BallChasingService implements IBallchasingService {

    async createSeasonGroup(seasonNumber: number): Promise<string> {
        return "";
    }

    async createMatchGroup(match: Match): Promise<string> {
        return "";    
    }

    async createFixtureGroup(fixture: Fixture): Promise<string> {
        return "";
    }

    async createSeriesGroup(series: Series): Promise<string> {
        return "";
    }
}