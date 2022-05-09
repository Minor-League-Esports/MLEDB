import {Field, InputType, registerEnumType} from "type-graphql";

export enum League {
    FOUNDATION = "FOUNDATION",
    ACADEMY = "ACADEMY",
    CHAMPION = "CHAMPION",
    MASTER = "MASTER",
    PREMIER = "PREMIER",
    PREMIERPLUS = "PREMIERPLUS",
    UNKNOWN = "UNKNOWN"
}
export const LeagueOrdinals = [
    League.PREMIERPLUS,
    League.PREMIER,
    League.MASTER,
    League.CHAMPION,
    League.ACADEMY,
    League.FOUNDATION
];

@InputType()
export class LeagueInput {
    @Field(() => League)
    league: League;
}

registerEnumType(League, {
    name: "League"
});
