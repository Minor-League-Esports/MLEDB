// import {MikroORM} from "@mikro-orm/core";
// import {EntityManager} from "@mikro-orm/postgresql";
// import {inject, injectable} from "inversify";
import {League} from "../../models/db/Enums/League";
import {Mode} from "../../models/db/Enums/Mode";
import {Fixture} from "../../models/db/Fixture/Fixture.type";
import {Team} from "../../models/db/Team/Team.type";
// import {IFixtureService} from "../Fixture/FixtureService";
// import {ISeasonService} from "../Season/SeasonService";
// import {ITeamService} from "../Team/TeamService";
// import {TYPES} from "../types";

export interface IStandingsService {
    getAllFixturesOfSeasonAndModeAndLeague(season: number, mode: Mode, league: League): Promise<Array<Fixture>>;

    getTeamRecords(league: League): Promise<Array<Team>>;
}

// @injectable()
// export class StandingsService implements IStandingsService {
//     @inject(TYPES.ORM) orm: MikroORM;
//     @inject(TYPES.FixtureService) fs: IFixtureService;
//     @inject(TYPES.SeasonService) ss: ISeasonService;
//     @inject(TYPES.TeamService) ts: ITeamService;

//     async getAllFixturesOfSeasonAndModeAndLeague(season: number, mode: Mode, league: League): Promise<Array<Fixture>> {
//         season = season ?? (await this.ss.getCurrentSeason())?.seasonNumber;
//         if (!season) {
//             throw new Error("Missing Season Error: season not provided and current season not found");
//         }
        
//         const qb = (this.orm.em as EntityManager).createQueryBuilder(Fixture)
//             .select("*")
//             .where({
//                 series: {
//                     league: league,
//                     mode: mode
//                 },
//                 match: {
//                     season: {
//                         seasonNumber: season
//                     }
//                 }
//             }, "$and");

//         const results = await qb.getResultList();
//         return results;
//     }

//     async getTeamRecords(season: number, mode: Mode, league: League): Promise<Array<Team>> {
//         const fixtures = await this.getAllFixturesOfSeasonAndModeAndLeague(season, mode, league);
//         const teams = await this.ts.getTeamsByLeague(league, season);
        
//         const results = fixtures.reduce((c, v) => {
//             const series = v.series.getItems().find(e => e.mode === mode);
//             if (!series) {
//                 return c;
//             }
//             const replays = series.replays.getItems();
//             if (!replays || replays.length) {
//                 return c;
//             }

//             for (const replay of replays) {
//                 if (!c[v.home.name]) {
//                     c[v.home.name] = 0;
//                 }
//                 if (!c[v.away.name]) {
//                     c[v.away.name] = 0;
//                 }
//                 c[v.home.name] += replay.winningTeam.name === v.home.name ? 1 : 0;
//                 c[v.away.name] += replay.winningTeam.name === v.away.name ? 1 : 0;
//             }
            
//             return c;
//         }, {});

//         return results;
//     }

//     private reduceFixtureToTeamRecord(c: any, v: Fixture): any {
//         const series = v.series.getItems().find(e => e.mode === mode);
//         if (!series) {
//             return c;
//         }
//         const replays = series.replays.getItems();
//         if (!replays || replays.length) {
//             return c;
//         }

//         for (const replay of replays) {
//             c[v.home.name] += replay.winningTeam.name === v.home.name ? 1 : 0;
//             c[v.away.name] += replay.winningTeam.name === v.away.name ? 1 : 0;
//         }
//         return c;
//     }
// }


