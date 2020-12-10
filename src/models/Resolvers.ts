import {ChannelMapResolver} from "./ChannelMap/ChannelMap.resolver";
import {SalaryCapResolver} from "./SalaryCap/SalaryCap.resolver";
import {TeamToCaptainResolver} from "./TeamToCaptain/TeamToCaptain.resolver";
import {PlayerToOrgResolver} from "./PlayerToOrg/PlayerToOrg.resolver";
import {PlayerStatsResolver} from "./PlayerStats/PlayerStats.resolver";
import {PlayerStatsCoreResolver} from "./PlayerStatsCore/PlayerStatsCore.resolver";
import {SeriesReplayResolver} from "./SeriesReplay/SeriesReplay.resolver";
import {TeamCoreStatsResolver} from "./TeamCoreStats/TeamCoreStats.resolver";
import {SeasonResolver} from "./Season/Season.resolver";
import {StreamEventResolver} from "./StreamEvent/StreamEvent.resolver";
import {SeriesResolver} from "./Series/Series.resolver";
import {FixtureResolver} from "./Fixture/Fixture.resolver";
import {MatchResolver} from "./Match/Match.resolver";
import {PlayerHistoryResolver} from "./PlayerHistory/PlayerHistory.resolver";
import {PlayerAccountResolver} from "./PlayerAccount/PlayerAccount.resolver";
import {DivisionResolver} from "./Division/Division.resolver";
import {PlayerResolver} from "./Player/Player.resolver";
import {TeamResolver} from "./Team/Team.resolver";

export const Resolvers: [Function, ...Function[]] = [
    ChannelMapResolver,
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
]


