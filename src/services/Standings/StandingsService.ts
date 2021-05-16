import {MikroORM} from "@mikro-orm/core";
import {EntityManager} from "@mikro-orm/postgresql";
import {Collection} from "discord.js";
import {inject, injectable} from "inversify";
import {League} from "../../models/db/Enums/League";
import {Mode} from "../../models/db/Enums/Mode";
import {IFixtureService} from "../Fixture/FixtureService";
import {IReportCardsService} from "../ReportCards/ReportCardsService";
import {ISeasonService} from "../Season/SeasonService";
import {ISeriesService} from "../Series/SeriesService";
import {ITeamService} from "../Team/TeamService";
import {TYPES} from "../types";

export interface IStandingsService {
    getStandings(season: number, mode: Mode, league: League): Promise<Array<ITeamStandings>>;
}

@injectable()
export class StandingsService implements IStandingsService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.FixtureService) fs: IFixtureService;
    @inject(TYPES.SeasonService) ss: ISeasonService;
    @inject(TYPES.TeamService) ts: ITeamService;
    @inject(TYPES.ReportCardsService) rcs: IReportCardsService;
    @inject(TYPES.SeriesService) seriesService: ISeriesService;

    async getStandings(season: number, mode: Mode, league: League): Promise<Array<ITeamStandings>> {
        const em: EntityManager = (this.orm.em as EntityManager);
        const queryResult = await em.execute(`
SELECT
    TEAM.NAME AS "team_name",
    SERIES.LEAGUE AS "league",
    SERIES.MODE AS "mode",
    COUNT(SERIES_REPLAY) FILTER(WHERE TEAM.NAME = SERIES_REPLAY.WINNING_TEAM_NAME) AS "games_won",
    COUNT(SERIES_REPLAY) FILTER(WHERE TEAM.NAME != SERIES_REPLAY.WINNING_TEAM_NAME) AS "games_lost",
    CAST(COUNT(SERIES_REPLAY) FILTER(WHERE TEAM.NAME = SERIES_REPLAY.WINNING_TEAM_NAME) AS DECIMAL) / CAST(COUNT(SERIES_REPLAY) AS DECIMAL) AS "win_percent",
    COUNT(SERIES_REPLAY) AS "games_played"
FROM TEAM
    INNER JOIN FIXTURE ON FIXTURE.HOME_NAME = TEAM.NAME OR FIXTURE.AWAY_NAME = TEAM.NAME
    INNER JOIN SERIES ON SERIES.FIXTURE_ID = FIXTURE.ID
    INNER JOIN SERIES_REPLAY ON SERIES_REPLAY.SERIES_ID = SERIES.ID
    INNER JOIN MATCH ON FIXTURE.MATCH_ID = MATCH.ID
WHERE MATCH.SEASON = '${season}'
AND SERIES.LEAGUE = '${league}'
AND SERIES.MODE = '${mode}'
GROUP BY TEAM.NAME, SERIES.LEAGUE, SERIES.MODE`);

        const standings: Array<ITeamStandings> = [];
        for (const r of queryResult) {
            const its: ITeamStandings = {
                team: r["team_name"],
                league: r["league"],
                mode: r["mode"],
                gamesPlayed: Number(r["games_played"]),
                wins: Number(r["games_won"]),
                losses: Number(r["games_lost"]),
                winPercent: Number(r["win_percent"])
            };
            standings.push(its);
        }

        return standings;
    }
}

export interface ITeamStandings {
    team: string;
    league: League;
    mode: Mode;

    wins: number;
    losses: number;
    gamesPlayed: number;
    winPercent: number;
}

export interface IStandings {
    league: League;
    mode: Mode;

    wins: Collection<string, number>;
    losses: Collection<string, number>;
    gamesPlayed: Collection<string, number>;
    winPercent: Collection<string, number>;
}
