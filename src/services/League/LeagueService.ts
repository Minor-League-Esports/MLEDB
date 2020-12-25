import {League} from "../../models/db/Enums/League";
import {injectable} from "inversify";

export interface ILeagueService {
    resolveLeague(leagueName: string): League;
}

@injectable()
export class LeagueService implements ILeagueService {
    resolveLeague(leagueName: string): League {
        // TODO: Change to use enum fanciness @0c370t
        switch (leagueName.toUpperCase()) {
            case "FL":
            case "FOUNDATION":
                return League.FOUNDATION;
            case "AL":
            case "ACADEMY":
                return League.ACADEMY;
            case "CL":
            case "CHAMPION":
                return League.CHAMPION;
            case "ML":
            case "MASTER":
                return League.MASTER;
            case "PL":
            case "PREMIER":
                return League.PREMIER;
            default:
                return League.UNKNOWN;
        }
    }

}