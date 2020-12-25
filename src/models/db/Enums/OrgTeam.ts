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
}

@InputType()
class OrgTeamInput {
    @Field(type => OrgTeam)
    orgteam: OrgTeam;
}

registerEnumType(OrgTeam, {
    name: "OrgTeam"
})