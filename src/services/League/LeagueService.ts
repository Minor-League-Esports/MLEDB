import {League} from "../../models/db/Enums/League";
import {injectable} from "inversify";

export interface ILeagueService {
    resolveLeague(leagueName: string): League;
}

@injectable()
export class LeagueService implements ILeagueService {
    resolveLeague(leagueName: string): League {
        switch (leagueName.toUpperCase()) {
            case "F":
            case "FL":
            case "FOUNDATION":
                return League.FOUNDATION;
            case "A":
            case "AL":
            case "ACADEMY":
                return League.ACADEMY;
            case "C":
            case "CL":
            case "CHAMPION":
                return League.CHAMPION;
            case "M":
            case "ML":
            case "MASTER":
                return League.MASTER;
            case "P":
            case "PL":
            case "PREMIER":
                return League.PREMIER;
            default:
                return League.UNKNOWN;
        }
    }

}