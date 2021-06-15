import { Field, InputType, registerEnumType } from "type-graphql";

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
    AFFILIATE_BROADCASTER,
}

export function orgTeamToString(orgTeam: OrgTeam): string {
    switch (orgTeam) {
        case OrgTeam.MLEDB_ADMIN:
            return "MLEDB Admin";
        case OrgTeam.LEADERSHIP:
            return "Leadership";
        case OrgTeam.COUNCIL:
            return "Council";
        case OrgTeam.COORDINATOR:
            return "Coordinator";
        case OrgTeam.LEAGUE_OPERATIONS:
            return "League Operations";
        case OrgTeam.PRODUCTION:
            return "Production";
        case OrgTeam.MODERATORS:
            return "Moderators";
        case OrgTeam.COMMUNITY:
            return "Community";
        case OrgTeam.MARKETING:
            return "Marketing";
        case OrgTeam.STATISTICS:
            return "Statistics";
        case OrgTeam.SPONSORSHIP:
            return "Sponsorship";
        case OrgTeam.AFFILIATE_BROADCASTER:
            return "Affiliate Broadcaster";
    }
}

@InputType()
export class OrgTeamInput {
    @Field(() => OrgTeam)
    orgteam: OrgTeam;
}

registerEnumType(OrgTeam, {
    name: "OrgTeam",
});
