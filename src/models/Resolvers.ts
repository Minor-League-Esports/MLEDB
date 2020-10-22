import {PlayerHistoryResolver} from "./PlayerHistory/PlayerHistory.resolver";
import {PlayerAccountResolver} from "./PlayerAccount/PlayerAccount.resolver";
import {DivisionResolver} from "./Division/Division.resolver";
import {PlayerResolver} from "./Player/Player.resolver";
import {TeamResolver} from "./Team/Team.resolver";

export const Resolvers: [Function, ...Function[]] = [
    PlayerHistoryResolver,
    PlayerAccountResolver,
    TeamResolver,
    DivisionResolver,
    PlayerResolver,
]

