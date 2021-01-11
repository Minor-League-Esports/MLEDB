import {Field, InputType, registerEnumType} from "type-graphql";

export enum League {
    FOUNDATION = "FOUNDATION",
    ACADEMY = "ACADEMY",
    CHAMPION = "CHAMPION",
    MASTER = "MASTER",
    PREMIER = "PREMIER",
    UNKNOWN = "UNKNOWN"
}

@InputType()
export class LeagueInput {
    @Field(() => League)
    league: League;
}

registerEnumType(League, {
    name: "League"
});