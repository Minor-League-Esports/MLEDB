import {AuthenticationTier} from "../../db/Enums/AuthenticationTier";

export class HelpCommandInfo {
    prefix: string;
    command: string;
    arguments: string[];
    description: string;
    verboseDescription: string;
    authTier: AuthenticationTier;
}