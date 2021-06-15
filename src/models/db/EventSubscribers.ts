import { PlayerSubscriber } from "./Player/Player.eventSubscriber";
import { EventSubscriber } from "@mikro-orm/core";
import { Player } from "./Player/Player.type";
import { PlayerStatsCoreEventSubscriber } from "./PlayerStatsCore/PlayerStatsCore.eventSubscriber";
import { PlayerStatsCore } from "./PlayerStatsCore/PlayerStatsCore.type";
import { SeriesEventSubscriber } from "./Series/Series.eventSubscriber";
import { Series } from "./Series/Series.type";
import { PlayerAccount } from "./PlayerAccount/PlayerAccount.type";
import { PlayerAccountEventSubscriber } from "./PlayerAccount/PlayerAccount.eventSubscriber";
import { EloDataEventSubscriber } from "./EloData/EloData.eventSubscriber";
import { EloData } from "./EloData/EloData.type";
import { TeamSubscriber } from "./Team/Team.eventSubscriber";
import { Team } from "./Team/Team.type";
import { TeamToCaptainEventSubscriber } from "./TeamToCaptain/TeamToCaptain.eventSubscriber";
import { TeamToCaptain } from "./TeamToCaptain/TeamToCaptain.type";
import { StreamEvent } from "./StreamEvent/StreamEvent.type";
import { StreamEventEventSubscriber } from "./StreamEvent/StreamEvent.eventSubscriber";
import { SeriesReplayEventSubscriber } from "./SeriesReplay/SeriesReplay.eventSubscriber";
import { SeriesReplay } from "./SeriesReplay/SeriesReplay.type";
import { EligibilityDataEventSubscriber } from "./EligibilityData/EligibilityData.eventSubscriber";
import { EligibilityData } from "./EligibilityData/EligibilityData.type";

export const Subscribers: EventSubscriber[] = [
    PlayerSubscriber as EventSubscriber<Player>,
    PlayerStatsCoreEventSubscriber as EventSubscriber<PlayerStatsCore>,
    SeriesEventSubscriber as EventSubscriber<Series>,
    StreamEventEventSubscriber as EventSubscriber<StreamEvent>,
    PlayerAccountEventSubscriber as EventSubscriber<PlayerAccount>,
    EloDataEventSubscriber as EventSubscriber<EloData>,
    TeamSubscriber as EventSubscriber<Team>,
    TeamToCaptainEventSubscriber as EventSubscriber<TeamToCaptain>,
    SeriesReplayEventSubscriber as EventSubscriber<SeriesReplay>,
    EligibilityDataEventSubscriber as EventSubscriber<EligibilityData>,
];
