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

export const orgTeamStrings = new Map<OrgTeam, string[]>([
    [OrgTeam.MLEDB_ADMIN, ["mledb admin", "mledb", "dev", "developer", "bot", "bot team"]],
    [OrgTeam.LEADERSHIP, ["leadership"]],
    [OrgTeam.COUNCIL, ["council"]],
    [OrgTeam.COORDINATOR, ["coordinator", "coord"]],
    [OrgTeam.LEAGUE_OPERATIONS, ["league operations", "league ops", "lo"]],
    [OrgTeam.PRODUCTION, ["production", "prod"]],
    [OrgTeam.MODERATORS, ["moderators", "mods"]],
    [OrgTeam.COMMUNITY, ["community", "experience"]],
    [OrgTeam.MARKETING, ["marketing"]],
    [OrgTeam.STATISTICS, ["statistics", "stats", "stonts", "stonks"]],
    [OrgTeam.SPONSORSHIP, ["sponsorship"]],
    [OrgTeam.AFFILIATE_BROADCASTER, ["affiliate broadcaster", "affiliate"]]
]);

export function stringToOrgTeam(name: string): OrgTeam {
    let found = false;
    let retVal = OrgTeam.MLEDB_ADMIN;
    orgTeamStrings.forEach(function(strings, team){
        if(strings.includes(name)){
            found = true;
            retVal = team;
        }
    });

    if(found){
        return retVal;
    }
    else{
        throw new NotFoundError("Invalid OrgTeam name");
    }
}

export function orgTeamtoStrings(team: OrgTeam): string[]{
    if(orgTeamStrings.has(team)){
        return orgTeamStrings.get(team)!;
    }
    else{
        throw new NotFoundError(`orgTeamStrings does not contain a string for OrgTeam=${team}`);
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