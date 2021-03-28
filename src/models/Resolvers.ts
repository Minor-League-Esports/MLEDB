import {RootBallchasingGroupIdResolver} from "./db/RootBallchasingGroupId/RootBallchasingGroupId.resolver";
import {BallchasingGroupIdResolver} from "./db/BallchasingGroupId/BallchasingGroupId.resolver";
import {EligibilityDataResolver} from "./db/EligibilityData/EligibilityData.resolver";
import {EloDataResolver} from "./db/EloData/EloData.resolver";
import {ScrimResolver} from "./db/Scrim/Scrim.resolver";
import {SalaryCapResolver} from "./db/SalaryCap/SalaryCap.resolver";
import {TeamToCaptainResolver} from "./db/TeamToCaptain/TeamToCaptain.resolver";
import {PlayerToOrgResolver} from "./db/PlayerToOrg/PlayerToOrg.resolver";
import {PlayerStatsResolver} from "./db/PlayerStats/PlayerStats.resolver";
import {PlayerStatsCoreResolver} from "./db/PlayerStatsCore/PlayerStatsCore.resolver";
import {SeriesReplayResolver} from "./db/SeriesReplay/SeriesReplay.resolver";
import {TeamCoreStatsResolver} from "./db/TeamCoreStats/TeamCoreStats.resolver";
import {SeasonResolver} from "./db/Season/Season.resolver";
import {StreamEventResolver} from "./db/StreamEvent/StreamEvent.resolver";
import {SeriesResolver} from "./db/Series/Series.resolver";
import {FixtureResolver} from "./db/Fixture/Fixture.resolver";
import {MatchResolver} from "./db/Match/Match.resolver";
import {PlayerHistoryResolver} from "./db/PlayerHistory/PlayerHistory.resolver";
import {PlayerAccountResolver} from "./db/PlayerAccount/PlayerAccount.resolver";
import {DivisionResolver} from "./db/Division/Division.resolver";
import {PlayerResolver} from "./db/Player/Player.resolver";
import {TeamResolver} from "./db/Team/Team.resolver";
import {AuthenticationResolver} from "./db/Authentication/Authentication.resolver";

export const Resolvers: [any, ...any[]] = [
    RootBallchasingGroupIdResolver,
    BallchasingGroupIdResolver,
    ScrimResolver,
    TeamToCaptainResolver,
    PlayerToOrgResolver,
    PlayerStatsResolver,
    PlayerStatsCoreResolver,
    SeriesReplayResolver,
    TeamCoreStatsResolver,
    SeasonResolver,
    StreamEventResolver,
    SeriesResolver,
    FixtureResolver,
    MatchResolver,
    PlayerHistoryResolver,
    PlayerAccountResolver,
    TeamResolver,
    DivisionResolver,
    PlayerResolver,
    SalaryCapResolver,
    EloDataResolver,
    EligibilityDataResolver,
    AuthenticationResolver
];
