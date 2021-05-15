import {MikroORM} from "@mikro-orm/core";
import {EntityManager} from "@mikro-orm/postgresql";
import {Collection} from "discord.js";
import {inject, injectable} from "inversify";
import {League} from "../../models/db/Enums/League";
import {Mode} from "../../models/db/Enums/Mode";
import {Fixture} from "../../models/db/Fixture/Fixture.type";
import {IFixtureService} from "../Fixture/FixtureService";
import {IReportCardsService} from "../ReportCards/ReportCardsService";
import {ISeasonService} from "../Season/SeasonService";
import {ITeamService} from "../Team/TeamService";
import {TYPES} from "../types";

export interface IStandingsService {
    getAllFixturesOfSeasonAndModeAndLeague(season: number, mode: Mode, league: League): Promise<Array<Fixture>>;

    getTeamRecords(season: number, mode: Mode, league: League): Promise<IStandings>;
}

@injectable()
export class StandingsService implements IStandingsService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.FixtureService) fs: IFixtureService;
    @inject(TYPES.SeasonService) ss: ISeasonService;
    @inject(TYPES.TeamService) ts: ITeamService;
    @inject(TYPES.ReportCardsService) rcs: IReportCardsService;

    async getAllFixturesOfSeasonAndModeAndLeague(season: number, mode: Mode, league: League): Promise<Array<Fixture>> {
        season = season ?? (await this.ss.getCurrentSeason())?.seasonNumber;
        if (!season) {
            throw new Error("Missing Season Error: season not provided and current season not found");
        }
        
        const qb = (this.orm.em as EntityManager).createQueryBuilder(Fixture)
            .select("*")
            .where({
                series: {
                    league: league,
                    mode: mode
                },
                match: {
                    season: {
                        seasonNumber: season
                    }
                }
            }, "$and");

        const results = await qb.getResultList();
        return results;
    }

    async getTeamRecords(season: number, mode: Mode, league: League): Promise<IStandings> {
        const fixtures = await this.getAllFixturesOfSeasonAndModeAndLeague(season, mode, league);
        const teams = await this.ts.getTeamsByLeague(league, season);
        
        const standings: IStandings = {
            league: league,
            mode: mode,
            wins: new Collection<string, number>(),
            losses: new Collection<string, number>(),
            gamesPlayed: new Collection<string, number>(),
            winPercent: new Collection<string, number>()
        };
        for (const team of teams) {
            standings.wins.set(team.name, 0);
            standings.losses.set(team.name, 0);
            standings.gamesPlayed.set(team.name, 0);
            standings.winPercent.set(team.name, 0);
        }

        for (const fixture of fixtures) {
            const series = fixture.series.getItems().find(e => e.mode === mode);
            if (!series) {
                continue;
            }
            const replays = series.replays.getItems();
            if (!replays || replays.length) {
                continue;
            }

            const results = await this.rcs.getSeriesResults(replays);
            if (!results.winningTeam || !results.losingTeam) {
                throw new Error("Missing team error: team not found on reportCardsService.getSeriesResults");
            }

            // no need to set these if the score is 0
            if (results.winningGameScore) {
                standings.wins.set(results.winningTeam.name, results.winningGameScore + (standings.wins.get(results.winningTeam.name) ?? 0));
                standings.losses.set(results.losingTeam.name, results.winningGameScore + (standings.losses.get(results.losingTeam.name) ?? 0));
            }

            // no need to set these if the score is 0
            if (results.losingTeamScore) {
                standings.wins.set(results.losingTeam.name, results.losingTeamScore + (standings.wins.get(results.losingTeam.name) ?? 0));
                standings.losses.set(results.winningTeam.name, results.losingTeamScore + (standings.losses.get(results.winningTeam.name) ?? 0));
            }

            // no need to set these if the score is 0
            if (results.winningGameScore || results.losingTeamScore) {
                const gamesPlayed = results.winningGameScore + results.losingTeamScore;
                standings.gamesPlayed.set(results.winningTeam.name, gamesPlayed + (standings.gamesPlayed.get(results.winningTeam.name) ?? 0));
                standings.gamesPlayed.set(results.losingTeam.name, gamesPlayed + (standings.gamesPlayed.get(results.losingTeam.name) ?? 0));

                if (standings.gamesPlayed.get(results.winningTeam.name)) {
                    standings.winPercent.set(results.winningTeam.name, (standings.wins.get(results.winningTeam.name) ?? 0) / (standings.gamesPlayed.get(results.winningTeam.name) ?? 0));
                }
                if (standings.gamesPlayed.get(results.losingTeam.name)) {
                    standings.winPercent.set(results.losingTeam.name, (standings.wins.get(results.losingTeam.name) ?? 0) / (standings.gamesPlayed.get(results.losingTeam.name) ?? 0));
                }
            }
        }

        return standings;
    }
}

export interface IStandings {
    league: League;
    mode: Mode;

    wins: Collection<string, number>;
    losses: Collection<string, number>;
    gamesPlayed: Collection<string, number>;
    winPercent: Collection<string, number>;
}
