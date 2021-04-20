import {DraftOrderService, IDraftOrderService} from "./DraftOrder/DraftOrderService";
import {ConfigService, IConfigService} from "./Config/ConfigService";
import {LeagueBrandingService, ILeagueBrandingService} from "./LeagueBranding/LeagueBrandingService";
import {ContextService, IContextService} from "./Context/ContextService";
import {TransactionUpdateService, ITransactionUpdateService} from "./Transaction/TransactionUpdateService";
import {EloWorkerService, IEloWorkerService} from "./Elo/EloWorkerService";
import {DateTimeService, IDateTimeService} from "./DateTime/DateTimeService";
import {EloDbService, IEloDbService} from "./Elo/EloDbService";
import {ReportCardsService, IReportCardsService} from "./ReportCards/ReportCardsService";
import {EloService, IEloService} from "./Elo/EloService";
import {ReplayUploadService, IReplayUploadService} from "./ReplayUpload/ReplayUploadService";
import {PlatformService, IPlatformService} from "./Platform/PlatformService";
import {TransactionNotificationService, ITransactionNotificationService} from "./Transaction/TransactionNotificationService";
import {RateLimitService, IRateLimitService} from "./RateLimit/RateLimitService";
import {DiscordHelperService, IDiscordHelperService} from "./DiscordHelper/DiscordHelperService";
import {LogService, ILogService} from "./Log/LogService";
import {ScrimService, IScrimService} from "./Scrim/ScrimService";
import {ITeamToCaptainService, TeamToCaptainService} from "./TeamToCaptain/TeamToCaptainService";
import {ChannelMapService, IChannelMapService} from "./ChannelMap/ChannelMapService";
import {FileStorageService, IFileStorageService} from "./FileStorage/FileStorageService";
import {ITransactionService, TransactionService} from "./Transaction/TransactionService";
import {ISalaryCapService, SalaryCapService} from "./SalaryCap/SalaryCapService";
import {AuthenticationService, IAuthenticationService} from "./Authentication/AuthenticationService";
import {ISeriesReplayService, SeriesReplayService} from "./SeriesReplay/SeriesReplayService";
import {ITeamCoreStatsService, TeamCoreStatsService} from "./TeamCoreStats/TeamCoreStatsService";
import {IStreamEventService, StreamEventService} from "./StreamEvent/StreamEventService";
import {ISeriesService, SeriesService} from "./Series/SeriesService";
import {ISeasonService, SeasonService} from "./Season/SeasonService";
import {IPlayerStatsCoreService, PlayerStatsCoreService} from "./PlayerStats/PlayerStatsCoreService";
import {IPlayerStatsService, PlayerStatsService} from "./PlayerStats/PlayerStatsService";
import {IPlayerHistoryService, PlayerHistoryService} from "./PlayerHistory/PlayerHistoryService";
import {IMatchService, MatchService} from "./Match/MatchService";
import {FixtureService, IFixtureService} from "./Fixture/FixtureService";
import {DivisionService, IDivisionService} from "./Division/DivisionService";
import {IReplayFileService, ReplayFileService} from "./ReplayFile/ReplayFileService";
import {IStreamService, StreamService} from "./Stream/StreamService";
import {BallchasingService, IBallchasingService} from "./Ballchasing/BallchasingService";
import {HelpCommandService, IHelpCommandService} from "./HelpCommand/HelpCommandService";
import {BrandingService, IBrandingService} from "./Branding/BrandingService";
import {ArrayHelperService, IArrayHelperService } from "./ArrayHelper/ArrayHelperService";
import {RosterLockService, IRosterLockService} from "./RosterLock/RosterLockService";
import {Container} from "inversify";
import {TYPES} from "./types";
import getDecorators from "inversify-inject-decorators";
import {MikroORM} from "@mikro-orm/core";
import {getORM} from "../factories/ORMFactory";
import {Redis} from "ioredis";
import {getRedis} from "../factories/IORedisFactory";
import {IPsyonixService, PsyonixService} from "./Psyonix/PsyonixService";
import {Client} from "@typeit/discord";
import {getDiscordClient} from "../factories/DiscordClientFactory";
import {IPlayerService, PlayerService} from "./Player/PlayerService";
import {IPlayerAccountService, PlayerAccountService} from "./Player/PlayerAccountService";
import {ITeamService, TeamService} from "./Team/TeamService";
import {ILeagueService, LeagueService} from "./League/LeagueService";
import {ISalaryCheckService, SalaryCheckService} from "./SalaryCheck/SalaryCheckService";
import {IScrimInternalService, ScrimInternalService} from "./Scrim/ScrimInternalService";
import {IScrimStateService, ScrimStateService} from "./Scrim/ScrimStateService";
import {IScrimChannelService, ScrimChannelService} from "./Scrim/ScrimChannelService";
import {IScrimRoleService, ScrimRoleService} from "./Scrim/ScrimRoleService";
import {IScrimManagerService, ScrimManagerService} from "./Scrim/ScrimManagerService";
import {IScrimCollectorService, ScrimCollectorService} from "./Scrim/ScrimCollectorService";
import {IScrimEmbedService, ScrimEmbedService} from "./Scrim/ScrimEmbedService";
import {IModeService, ModeService} from "./Mode/ModeService";
import {IDiscordEmbedService, DiscordEmbedService} from "./DiscordEmbedService/DiscordEmbedService";
import * as chrono from "chrono-node";
import {IEligibilityService, EligibilityService} from "./Eligibility/EligibilityService";
import {IEligibilityDataService, EligibilityDataService} from "./Eligibility/EligibilityDataService";
import { FranchiseStaffService, IFranchiseStaffService } from "./FranchiseStaff/FranchiseStaffService";
import { IStreamEventEmbedService, StreamEventEmbedService } from "./StreamEvent/StreamEventEmbedService";
import {ISchedulingChannelService, SchedulingChannelService} from "./SchedulingChannelService/SchedulingChannelService";
import {IWaiverService, WaiverService} from "./Waiver/WaiverService";

let initialized = false;

export const myContainer = new Container();

export let lazyInject = getDecorators(myContainer, true).lazyInject;

export const initInversify = async (withBot = false): Promise<Container> => {
    if (initialized) return myContainer;


    // Service bindings
    myContainer.bind<IConfigService>(TYPES.ConfigService).to(ConfigService);
    myContainer.bind<ILeagueBrandingService>(TYPES.LeagueBrandingService).to(LeagueBrandingService);
    myContainer.bind<IEloWorkerService>(TYPES.EloWorkerService).to(EloWorkerService);
    myContainer.bind<IDateTimeService>(TYPES.DateTimeService).to(DateTimeService);
    myContainer.bind<ITransactionUpdateService>(TYPES.TransactionUpdateService).to(TransactionUpdateService);
    myContainer.bind<IEloDbService>(TYPES.EloDbService).to(EloDbService);
    myContainer.bind<IEloService>(TYPES.EloService).to(EloService);
    myContainer.bind<IPlatformService>(TYPES.PlatformService).to(PlatformService);
    myContainer.bind<IRateLimitService>(TYPES.RateLimitService).to(RateLimitService);
    myContainer.bind<IDiscordHelperService>(TYPES.DiscordHelperService).to(DiscordHelperService);
    myContainer.bind<ILogService>(TYPES.LogService).to(LogService);
    myContainer.bind<IScrimService>(TYPES.ScrimService).to(ScrimService);
    myContainer.bind<IRosterLockService>(TYPES.RosterLockService).to(RosterLockService);
    myContainer.bind<IReplayFileService>(TYPES.ReplayFileService).to(ReplayFileService);
    myContainer.bind<IStreamService>(TYPES.StreamService).to(StreamService);
    myContainer.bind<IBallchasingService>(TYPES.BallchasingService).to(BallchasingService);
    myContainer.bind<IHelpCommandService>(TYPES.HelpCommandService).to(HelpCommandService);
    myContainer.bind<IBrandingService>(TYPES.BrandingService).to(BrandingService);
    myContainer.bind<ITeamToCaptainService>(TYPES.TeamToCaptainService).to(TeamToCaptainService);
    myContainer.bind<IChannelMapService>(TYPES.ChannelMapService).to(ChannelMapService);
    myContainer.bind<IFileStorageService>(TYPES.FileStorageService).to(FileStorageService);
    myContainer.bind<ITransactionService>(TYPES.TransactionService).to(TransactionService);
    myContainer.bind<ITransactionNotificationService>(TYPES.TransactionNotificationService).to(TransactionNotificationService);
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
    myContainer.bind<IModeService>(TYPES.ModeService).to(ModeService);
    myContainer.bind<IStreamEventService>(TYPES.StreamEventService).to(StreamEventService);
    myContainer.bind<IMatchService>(TYPES.MatchService).to(MatchService);
    myContainer.bind<IPlayerHistoryService>(TYPES.PlayerHistoryService).to(PlayerHistoryService);
    myContainer.bind<IPlayerStatsService>(TYPES.PlayerStatsService).to(PlayerStatsService);
    myContainer.bind<IPlayerStatsCoreService>(TYPES.PlayerStatsCoreService).to(PlayerStatsCoreService);
    myContainer.bind<ISeasonService>(TYPES.SeasonService).to(SeasonService);
    myContainer.bind<ISeriesService>(TYPES.SeriesService).to(SeriesService);
    myContainer.bind<IPsyonixService>(TYPES.PsyonixService).to(PsyonixService);
    myContainer.bind<ISalaryCheckService>(TYPES.SalaryCheckService).to(SalaryCheckService);
    myContainer.bind<IScrimInternalService>(TYPES.ScrimInteralService).to(ScrimInternalService);
    myContainer.bind<IScrimStateService>(TYPES.ScrimStateService).to(ScrimStateService);
    myContainer.bind<IScrimCollectorService>(TYPES.ScrimCollectorService).to(ScrimCollectorService);
    myContainer.bind<IScrimChannelService>(TYPES.ScrimChannelService).to(ScrimChannelService);
    myContainer.bind<IScrimRoleService>(TYPES.ScrimRoleService).to(ScrimRoleService);
    myContainer.bind<IScrimManagerService>(TYPES.ScrimManagerService).to(ScrimManagerService);
    myContainer.bind<IScrimEmbedService>(TYPES.ScrimEmbedService).to(ScrimEmbedService);
    myContainer.bind<IArrayHelperService>(TYPES.ArrayHelperService).to(ArrayHelperService);
    myContainer.bind<IReplayUploadService>(TYPES.ReplayUploadService).to(ReplayUploadService);
    myContainer.bind<IReportCardsService>(TYPES.ReportCardsService).to(ReportCardsService);
    myContainer.bind<IDiscordEmbedService>(TYPES.DiscordEmbedService).to(DiscordEmbedService);
    myContainer.bind<IEligibilityService>(TYPES.EligibilityService).to(EligibilityService);
    myContainer.bind<IEligibilityDataService>(TYPES.EligibilityDataService).to(EligibilityDataService);
    myContainer.bind<IFranchiseStaffService>(TYPES.FranchiseStaffService).to(FranchiseStaffService);
    myContainer.bind<IStreamEventEmbedService>(TYPES.StreamEventEmbedService).to(StreamEventEmbedService);
    myContainer.bind<ISchedulingChannelService>(TYPES.SchedulingChannelService).to(SchedulingChannelService);
    myContainer.bind<IContextService>(TYPES.ContextService).to(ContextService);
    myContainer.bind<IWaiverService>(TYPES.WaiverService).to(WaiverService);
    myContainer.bind<IDraftOrderService>(TYPES.DraftOrderService).to(DraftOrderService);

    // Singleton bindings
    myContainer.bind<MikroORM>(TYPES.ORM).toConstantValue(await getORM());
    myContainer.bind<Redis>(TYPES.Redis).toConstantValue(await getRedis());
    if (withBot) {
        myContainer.bind<Client>(TYPES.DiscordClient).toConstantValue(await getDiscordClient());
    }

    // Customize Chrono to assume Eastern Time
    const chronoEastern = chrono.casual.clone();

    // Get our timezone offset by checking if we are in Daylight Savings Time or not
    // Daylight Savings Time is the most nonsensical thing ever created
    // https://www.change.org/search?q=daylight%20savings
    var currentDate = new Date();
    var currentYear = currentDate.getFullYear();

    // DST Start
    var firstOfMarch = new Date(currentYear, 2, 1);
    var daysUntilFirstSundayInMarch = (7 - firstOfMarch.getDay()) % 7;
    var secondSundayInMarch = firstOfMarch.getDate() + daysUntilFirstSundayInMarch + 7;
    // In UTC, DST in America begins on the second Sunday in March at 07:00am
    var dstStartDate = new Date(currentYear, 2, secondSundayInMarch, 7);

    // DST End
    var firstOfNovember = new Date(currentYear, 10, 1);
    var daysUntilFirstSundayInNov = (7 - firstOfNovember.getDay()) % 7;
    var firstSundayInNovember = firstOfNovember.getDate() + daysUntilFirstSundayInNov;
    // In UTC, DST in America ends on the first Sunday in November at 06:00am
    var dstEndDate = new Date(currentYear, 10, firstSundayInNovember, 6);

    const currentTimezoneOffset = currentDate > dstStartDate && currentDate < dstEndDate ? -240 : -300;

    chronoEastern.refiners.push({
        refine: (context, results) => {
            results.forEach(r => {
                r.start.assign("timezoneOffset", currentTimezoneOffset);
                r.end && r.end.assign("timezoneOffset", currentTimezoneOffset);
            });
            return results;
        }
    });
    myContainer.bind<chrono.Chrono>(TYPES.Chrono).toConstantValue(chronoEastern);

    lazyInject = getDecorators(myContainer, true).lazyInject;
    initialized = true;
    return myContainer;
};
