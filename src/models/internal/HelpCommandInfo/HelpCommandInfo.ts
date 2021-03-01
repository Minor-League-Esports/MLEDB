import {AuthenticationTier} from "../../db/Enums/AuthenticationTier";

export class HelpCommandInfo {
    prefix: string;
    command: string;
    arguments: string[];
    description: string;
    documentation: CommandDocumentation;
    authTier: AuthenticationTier;
}

export interface CommandDocumentation {
    verboseDescription: string;
    args: { [key: string]: string };
}