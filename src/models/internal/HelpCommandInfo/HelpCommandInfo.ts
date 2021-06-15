import { AuthenticationTier } from "../../db/Enums/AuthenticationTier";
import { OrgTeam } from "../../db/Enums/OrgTeam";

export class HelpCommandInfo {
    prefix: string;
    command: string;
    arguments: string[];
    description: string;
    documentation: CommandDocumentation;
    authTier: AuthenticationTier;
    orgTeams: OrgTeam[];
}

export interface CommandDocumentation {
    verboseDescription: string;
    args: { [key: string]: string };
}
