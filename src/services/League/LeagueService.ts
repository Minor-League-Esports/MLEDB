import {League} from "../../models/db/Enums/League";
import {injectable} from "inversify";

export interface ILeagueService {
    resolveLeague(leagueName: string): League;
    getLeagueUp(league: League): League;
    getLeagueDown(league: League): League;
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
    getLeagueUp(league: League): League {
        switch(league) {
            case League.FOUNDATION:
                return League.ACADEMY;
            case League.ACADEMY:
                return League.CHAMPION;
            case League.CHAMPION:
                return League.MASTER;
            case League.MASTER:
                return League.PREMIER;
            default:
                return League.UNKNOWN;
        }
    }
    getLeagueDown(league: League): League {
        switch(league) {
            case League.ACADEMY:
                return League.FOUNDATION;
            case League.CHAMPION:
                return League.ACADEMY;
            case League.MASTER:
                return League.CHAMPION;
            case League.PREMIER:
                return League.MASTER;
            default:
                return League.UNKNOWN;
        }
    }

}