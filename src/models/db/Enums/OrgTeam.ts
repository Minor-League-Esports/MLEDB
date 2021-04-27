import {Field, InputType, registerEnumType} from "type-graphql";

export enum OrgTeam {
    MLEDB_ADMIN,
    LEADERSHIP,
    COUNCIL,
    COORDINATOR,
    LEAGUE_OPERATIONS,
    PRODUCTION,
    MODERATORS,
    COMMUNITY,
    MARKETING,
    STATISTICS,
    SPONSORSHIP,
    AFFILIATE_BROADCASTER
}

@InputType()
export class OrgTeamInput {
    @Field(() => OrgTeam)
    orgteam: OrgTeam;
}

registerEnumType(OrgTeam, {
    name: "OrgTeam"
});