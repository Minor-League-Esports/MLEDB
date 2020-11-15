import {SeriesService, ISeriesService} from './Series/SeriesService.ts'
import {SeasonService, ISeasonService} from './Season/SeasonService.ts'
import {PlayerStatsCoreService, IPlayerStatsCoreService} from './PlayerStats/PlayerStatsCoreService.ts'
import {PlayerStatsService, IPlayerStatsService} from './PlayerStats/PlayerStatsService.ts'
import {PlayerHistoryService, IPlayerHistoryService} from './PlayerHistory/PlayerHistoryService.ts'
import {MatchService, IMatchService} from './Match/MatchService.ts'
import {FixtureService, IFixtureService} from './Fixture/FixtureService.ts'
import {DivisionService, IDivisionService} from './Division/DivisionService.ts'
import {Container} from "inversify";
import {TYPES} from "./types";
import {ILeagueService, LeagueService} from "./League/LeagueService";
import {IPlayerService, PlayerService} from "./Player/PlayerService";
import {IPlayerAccountService, PlayerAccountService} from "./Player/PlayerAccountService";
import {ITeamService, TeamService} from "./Team/TeamService";
import getDecorators from "inversify-inject-decorators";
import {MikroORM} from "@mikro-orm/core";
import {getORM} from "../ORMFactory";
import {Redis} from "ioredis";
import {getRedis} from "../IORedisFactory";

let initialized = false;
    myContainer.bind<ISeriesService>(TYPES.SeriesService).to(SeriesService);
export let myContainer = new Container();
    myContainer.bind<ISeasonService>(TYPES.SeasonService).to(SeasonService);
export let lazyInject = getDecorators(myContainer, true).lazyInject;
    myContainer.bind<IPlayerStatsCoreService>(TYPES.PlayerStatsCoreService).to(PlayerStatsCoreService);
export const initInversify = async () => {
    myContainer.bind<IPlayerStatsService>(TYPES.PlayerStatsService).to(PlayerStatsService);
    if (initialized) return;
    myContainer.bind<IPlayerHistoryService>(TYPES.PlayerHistoryService).to(PlayerHistoryService);

    myContainer.bind<IMatchService>(TYPES.MatchService).to(MatchService);
    // Service bindings
    myContainer.bind<IFixtureService>(TYPES.FixtureService).to(FixtureService);
    myContainer.bind<IPlayerService>(TYPES.PlayerService).to(PlayerService);
    myContainer.bind<IDivisionService>(TYPES.DivisionService).to(DivisionService);
    myContainer.bind<IPlayerAccountService>(TYPES.PlayerAccountService).to(PlayerAccountService);
    myContainer.bind<ITeamService>(TYPES.TeamService).to(TeamService);
    myContainer.bind<ILeagueService>(TYPES.LeagueService).to(LeagueService);

    // Singleton bindings

    myContainer.bind<MikroORM>(TYPES.ORM).toConstantValue(await getORM());
    myContainer.bind<Redis>(TYPES.Redis).toConstantValue(await getRedis());


    lazyInject = getDecorators(myContainer, true).lazyInject;
    initialized = true;
    console.log("Done.")
}