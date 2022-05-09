import {League} from "../../models/db/Enums/League";
import {injectable} from "inversify";

export interface ILeagueService {
    resolveLeague(leagueName: string): League;
    getLeagueUp(league: League): League;
    getLeagueDown(league: League): League;
    getMaxRosterSize(league: League): number;

    /**
     * Return 1 if newLeague is higher, -1 if lower, and 0 if UNKNOWN or equal.
     */
    discernLeagueDirection(league: League, newLeague: League): Promise<-1 | 0 | 1>;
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
            case "P+":
            case "PL+":
            case "PREMIERPLUS":
                return League.PREMIERPLUS;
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
            case League.PREMIER:
                return League.PREMIERPLUS;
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
            case League.PREMIERPLUS:
                return League.PREMIER;
            default:
                return League.UNKNOWN;
        }
    }

    getMaxRosterSize(league: League): number {
        switch (league) {
            case League.FOUNDATION:
            case League.ACADEMY:
            case League.CHAMPION:
            case League.MASTER:
                return 8;
            
            case League.PREMIER:
                return 5;
            
            default:
                return 0;
        }
    }


    async discernLeagueDirection(league: League, newLeague: League): Promise<-1 | 0 | 1> {
        // It's not a rank up if the league is equal or unknown
        if (league === League.UNKNOWN ||
            newLeague === League.UNKNOWN ||
            league === newLeague) {
            return 0;
        }

        // Set which current leagues would cause the new league to be a rank up
        const rankOutLeagues = [];
        if (newLeague === League.ACADEMY) {
            rankOutLeagues.push(League.FOUNDATION);
        }
        if (newLeague === League.CHAMPION) {
            rankOutLeagues.push(League.ACADEMY);
        }
        if (newLeague === League.MASTER) {
            rankOutLeagues.push(League.CHAMPION);
        }
        if (newLeague === League.PREMIER) {
            rankOutLeagues.push(League.MASTER);
        }

        // If our current league is in this array, we're ranking up
        // Otherwise we're ranking down
        if (rankOutLeagues.includes(league)) {
            return 1;
        }
        else {
            return -1;
        }
    }
}
