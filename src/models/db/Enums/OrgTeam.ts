import { NotFoundError } from "@mikro-orm/core";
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

export function stringToOrgTeam(name: string): OrgTeam {
    switch (name.toLowerCase()) {
        case "mledb admin":
        case "mledb":
            return OrgTeam.MLEDB_ADMIN;
        case "leadership":
            return OrgTeam.LEADERSHIP;
        case "council":
            return OrgTeam.COUNCIL;
        case "coordinator":
            return OrgTeam.COORDINATOR;
        case "league ops":
        case "lo":
            return OrgTeam.LEAGUE_OPERATIONS;
        case "production":
            return OrgTeam.PRODUCTION;
        case "moderators":
        case "mods":
            return OrgTeam.MODERATORS;
        case "community":
            return OrgTeam.COMMUNITY;
        case "marketing":
            return OrgTeam.MARKETING;
        case "statistics":
        case "stats":
            return OrgTeam.STATISTICS;
        case "sponsorship":
            return OrgTeam.SPONSORSHIP;
        case "affiliate broadcaster":
        case "affiliate":
            return OrgTeam.AFFILIATE_BROADCASTER;
        default:
            throw new NotFoundError("Invalid OrgTeam name");
    }
}

export function orgTeamToProperString(team: OrgTeam): string{
    switch(team){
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
    name: "OrgTeam"
});