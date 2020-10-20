import {DivisionResolver} from "./Division/Division.resolver";
import {PlayerResolver} from "./Player/Player.resolver";
import {TeamResolver} from "./Team/Team.resolver";

export const Resolvers: [Function, ...Function[]] = [
    TeamResolver,
    DivisionResolver,
    PlayerResolver,
]

