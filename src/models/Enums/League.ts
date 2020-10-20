import {Field, InputType, registerEnumType} from "type-graphql";

export enum League{
    FOUNDATION = "Foundation",
    ACADEMY = "Academy",
    CHAMPION = "Champion",
    MASTER = "Master",
    PREMIER = "Premier",
    UNKNOWN = "UNKNOWN"
}

@InputType()
class LeagueInput {
    @Field(type => League)
    league: League;
}

registerEnumType(League, {
    name: "League"
})