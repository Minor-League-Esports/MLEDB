"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Subscribers = void 0;
const Player_eventSubscriber_1 = require("./Player/Player.eventSubscriber");
const PlayerStatsCore_eventSubscriber_1 = require("./PlayerStatsCore/PlayerStatsCore.eventSubscriber");
const Series_eventSubscriber_1 = require("./Series/Series.eventSubscriber");
const PlayerAccount_eventSubscriber_1 = require("./PlayerAccount/PlayerAccount.eventSubscriber");
const EloData_eventSubscriber_1 = require("./EloData/EloData.eventSubscriber");
const Team_eventSubscriber_1 = require("./Team/Team.eventSubscriber");
const TeamToCaptain_eventSubscriber_1 = require("./TeamToCaptain/TeamToCaptain.eventSubscriber");
const StreamEvent_eventSubscriber_1 = require("./StreamEvent/StreamEvent.eventSubscriber");
const SeriesReplay_eventSubscriber_1 = require("./SeriesReplay/SeriesReplay.eventSubscriber");
const EligibilityData_eventSubscriber_1 = require("./EligibilityData/EligibilityData.eventSubscriber");
exports.Subscribers = [
    Player_eventSubscriber_1.PlayerSubscriber,
    PlayerStatsCore_eventSubscriber_1.PlayerStatsCoreEventSubscriber,
    Series_eventSubscriber_1.SeriesEventSubscriber,
    StreamEvent_eventSubscriber_1.StreamEventEventSubscriber,
    PlayerAccount_eventSubscriber_1.PlayerAccountEventSubscriber,
    EloData_eventSubscriber_1.EloDataEventSubscriber,
    Team_eventSubscriber_1.TeamSubscriber,
    TeamToCaptain_eventSubscriber_1.TeamToCaptainEventSubscriber,
    SeriesReplay_eventSubscriber_1.SeriesReplayEventSubscriber,
    EligibilityData_eventSubscriber_1.EligibilityDataEventSubscriber
];
