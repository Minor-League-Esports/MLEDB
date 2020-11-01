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
    StreamEventResolver,
    SeriesResolver,
    FixtureResolver,
    MatchResolver,
    PlayerHistoryResolver,
    PlayerAccountResolver,
    TeamResolver,
    DivisionResolver,
    PlayerResolver,
]

