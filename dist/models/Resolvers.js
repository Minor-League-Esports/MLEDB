"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Resolvers = void 0;
const EligibilityData_resolver_1 = require("./db/EligibilityData/EligibilityData.resolver");
const EloData_resolver_1 = require("./db/EloData/EloData.resolver");
const Scrim_resolver_1 = require("./db/Scrim/Scrim.resolver");
const SalaryCap_resolver_1 = require("./db/SalaryCap/SalaryCap.resolver");
const TeamToCaptain_resolver_1 = require("./db/TeamToCaptain/TeamToCaptain.resolver");
const PlayerToOrg_resolver_1 = require("./db/PlayerToOrg/PlayerToOrg.resolver");
const PlayerStats_resolver_1 = require("./db/PlayerStats/PlayerStats.resolver");
const PlayerStatsCore_resolver_1 = require("./db/PlayerStatsCore/PlayerStatsCore.resolver");
const SeriesReplay_resolver_1 = require("./db/SeriesReplay/SeriesReplay.resolver");
const TeamCoreStats_resolver_1 = require("./db/TeamCoreStats/TeamCoreStats.resolver");
const Season_resolver_1 = require("./db/Season/Season.resolver");
const StreamEvent_resolver_1 = require("./db/StreamEvent/StreamEvent.resolver");
const Series_resolver_1 = require("./db/Series/Series.resolver");
const Fixture_resolver_1 = require("./db/Fixture/Fixture.resolver");
const Match_resolver_1 = require("./db/Match/Match.resolver");
const PlayerHistory_resolver_1 = require("./db/PlayerHistory/PlayerHistory.resolver");
const PlayerAccount_resolver_1 = require("./db/PlayerAccount/PlayerAccount.resolver");
const Division_resolver_1 = require("./db/Division/Division.resolver");
const Player_resolver_1 = require("./db/Player/Player.resolver");
const Team_resolver_1 = require("./db/Team/Team.resolver");
const Authentication_resolver_1 = require("./db/Authentication/Authentication.resolver");
exports.Resolvers = [
    Scrim_resolver_1.ScrimResolver,
    TeamToCaptain_resolver_1.TeamToCaptainResolver,
    PlayerToOrg_resolver_1.PlayerToOrgResolver,
    PlayerStats_resolver_1.PlayerStatsResolver,
    PlayerStatsCore_resolver_1.PlayerStatsCoreResolver,
    SeriesReplay_resolver_1.SeriesReplayResolver,
    TeamCoreStats_resolver_1.TeamCoreStatsResolver,
    Season_resolver_1.SeasonResolver,
    StreamEvent_resolver_1.StreamEventResolver,
    Series_resolver_1.SeriesResolver,
    Fixture_resolver_1.FixtureResolver,
    Match_resolver_1.MatchResolver,
    PlayerHistory_resolver_1.PlayerHistoryResolver,
    PlayerAccount_resolver_1.PlayerAccountResolver,
    Team_resolver_1.TeamResolver,
    Division_resolver_1.DivisionResolver,
    Player_resolver_1.PlayerResolver,
    SalaryCap_resolver_1.SalaryCapResolver,
    EloData_resolver_1.EloDataResolver,
    EligibilityData_resolver_1.EligibilityDataResolver,
    Authentication_resolver_1.AuthenticationResolver
];
