import {AuthenticationService, IAuthenticationService} from './Authentication/AuthenticationService'
import {ISeriesReplayService, SeriesReplayService} from './SeriesReplay/SeriesReplayService'
import {ITeamCoreStatsService, TeamCoreStatsService} from './TeamCoreStats/TeamCoreStatsService'
import {IStreamEventService, StreamEventService} from './StreamEvent/StreamEventService'
import {ISeriesService, SeriesService} from './Series/SeriesService'
import {ISeasonService, SeasonService} from './Season/SeasonService'
import {IPlayerStatsCoreService, PlayerStatsCoreService} from './PlayerStats/PlayerStatsCoreService'
import {IPlayerStatsService, PlayerStatsService} from './PlayerStats/PlayerStatsService'
import {IPlayerHistoryService, PlayerHistoryService} from './PlayerHistory/PlayerHistoryService'
import {IMatchService, MatchService} from './Match/MatchService'
import {FixtureService, IFixtureService} from './Fixture/FixtureService'
import {DivisionService, IDivisionService} from './Division/DivisionService'
import {Container} from "inversify";
import {TYPES} from "./types";
import {ILeagueService, LeagueService} from "./League/LeagueService";
import {IPlayerService, PlayerService} from "./Player/PlayerService";
import {IPlayerAccountService, PlayerAccountService} from "./Player/PlayerAccountService";
import {ITeamService, TeamService} from "./Team/TeamService";
import getDecorators from "inversify-inject-decorators";
import { MikroORM } from "@mikro-orm/core";
import { getORM } from "../ORMFactory";
import { Redis } from "ioredis";
import { getRedis } from "../IORedisFactory";
import { TeamToCaptainService, ITeamToCaptainService } from './TeamToCaptain/TeamToCaptainService';
import { TeamManagementService, ITeamManagementService } from './Team/TeamManagementService';
import { ChannelMapService, IChannelMapService } from './ChannelMap/ChannelMapService';
import { FileStorageService, IFileStorageService } from './FileStorage/FileStorageService';
import { TransactionService, ITransactionService } from './Team/TransactionService';
import { SalaryCapService, ISalaryCapService } from './SalaryCap/SalaryCapService';
import { AuthenticationService, IAuthenticationService } from './Authentication/AuthenticationService';
import { ISeriesReplayService, SeriesReplayService } from './SeriesReplay/SeriesReplayService';
import { ITeamCoreStatsService, TeamCoreStatsService } from './TeamCoreStats/TeamCoreStatsService';
import { IStreamEventService, StreamEventService } from './StreamEvent/StreamEventService';
import { ISeriesService, SeriesService } from './Series/SeriesService';
import { ISeasonService, SeasonService } from './Season/SeasonService';
import { IPlayerStatsCoreService, PlayerStatsCoreService } from './PlayerStats/PlayerStatsCoreService';
import { IPlayerStatsService, PlayerStatsService } from './PlayerStats/PlayerStatsService';
import { IPlayerHistoryService, PlayerHistoryService} from './PlayerHistory/PlayerHistoryService';
import { IMatchService, MatchService } from './Match/MatchService';
import { FixtureService, IFixtureService } from './Fixture/FixtureService';
import { DivisionService, IDivisionService } from './Division/DivisionService';
import { IPsyonixService, PsyonixService } from './Psyonix/PsyonixService';
import {Client} from "@typeit/discord";
import {getDiscordClient} from "../factories/DiscordClientFactory";


let initialized = false;

export let myContainer = new Container();

export let lazyInject = getDecorators(myContainer, true).lazyInject;

export const initInversify = async (withBot: boolean = false) => {

    if (initialized) return;


    // Service bindings
    myContainer.bind<ITeamToCaptainService>(TYPES.TeamToCaptainService).to(TeamToCaptainService);
    myContainer.bind<ITeamManagementService>(TYPES.TeamManagementService).to(TeamManagementService);
    myContainer.bind<IChannelMapService>(TYPES.ChannelMapService).to(ChannelMapService);
    myContainer.bind<IFileStorageService>(TYPES.FileStorageService).to(FileStorageService);
    myContainer.bind<ITransactionService>(TYPES.TransactionService).to(TransactionService);
    myContainer.bind<ISalaryCapService>(TYPES.SalaryCapService).to(SalaryCapService);
    myContainer.bind<IAuthenticationService>(TYPES.AuthenticationService).to(AuthenticationService);
    myContainer.bind<ISeriesReplayService>(TYPES.SeriesReplayService).to(SeriesReplayService);
    myContainer.bind<ITeamCoreStatsService>(TYPES.TeamCoreStatsService).to(TeamCoreStatsService);
    myContainer.bind<IFixtureService>(TYPES.FixtureService).to(FixtureService);
    myContainer.bind<IPlayerService>(TYPES.PlayerService).to(PlayerService);
    myContainer.bind<IDivisionService>(TYPES.DivisionService).to(DivisionService);
    myContainer.bind<IPlayerAccountService>(TYPES.PlayerAccountService).to(PlayerAccountService);
    myContainer.bind<ITeamService>(TYPES.TeamService).to(TeamService);
    myContainer.bind<ILeagueService>(TYPES.LeagueService).to(LeagueService);
    myContainer.bind<IStreamEventService>(TYPES.StreamEventService).to(StreamEventService);
    myContainer.bind<IMatchService>(TYPES.MatchService).to(MatchService);
    myContainer.bind<IPlayerHistoryService>(TYPES.PlayerHistoryService).to(PlayerHistoryService);
    myContainer.bind<IPlayerStatsService>(TYPES.PlayerStatsService).to(PlayerStatsService);
    myContainer.bind<IPlayerStatsCoreService>(TYPES.PlayerStatsCoreService).to(PlayerStatsCoreService);
    myContainer.bind<ISeasonService>(TYPES.SeasonService).to(SeasonService);
    myContainer.bind<ISeriesService>(TYPES.SeriesService).to(SeriesService);
    myContainer.bind<IPsyonixService>(TYPES.PsyonixService).to(PsyonixService);


    // Singleton bindings
    myContainer.bind<MikroORM>(TYPES.ORM).toConstantValue(await getORM());
    myContainer.bind<Redis>(TYPES.Redis).toConstantValue(await getRedis());
    if (withBot) {
        console.log("Connecting to discord...");
        myContainer.bind<Client>(TYPES.DiscordClient).toConstantValue(await getDiscordClient());
    }

    lazyInject = getDecorators(myContainer, true).lazyInject;
    initialized = true;
    console.log("Done.")
}
