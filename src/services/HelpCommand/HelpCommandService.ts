import { injectable } from "inversify";
import { Client, CommandInfos } from "@typeit/discord";
import { AuthenticationTier } from "../../models/db/Enums/AuthenticationTier";
import { HelpCommandInfo } from "../../models/internal/HelpCommandInfo/HelpCommandInfo";
import { OrgTeam } from "../../models/db/Enums/OrgTeam";

export interface IHelpCommandService {
    getAllCommands(): Promise<HelpCommandInfo[]>;

    getFilteredCommandByAuthTier(authTier: AuthenticationTier): Promise<HelpCommandInfo[]>;

    getFilteredCommandByOrgTeams(orgTeams: OrgTeam[]): Promise<HelpCommandInfo[]>;

    getFilteredCommandByAuthTierAndOrgTeams(
        authTier: AuthenticationTier,
        orgTeams: OrgTeam[]
    ): Promise<HelpCommandInfo[]>;
}
@injectable()
export class HelpCommandService implements IHelpCommandService {
    _transformCommandInfos(command: CommandInfos): HelpCommandInfo {
        const helpCommandInfo = new HelpCommandInfo();
        helpCommandInfo.prefix = command.prefix.toString();
        helpCommandInfo.authTier = command.infos?.authTier || AuthenticationTier.ADMIN;
        helpCommandInfo.description = command.infos.description?.toString() || "Ping Riz to add a description here";
        const [commandName, ...args] = command.commandName.toString().split(" :");
        helpCommandInfo.orgTeams = command.infos?.orgTeams || [];
        helpCommandInfo.command = commandName;
        helpCommandInfo.arguments = args;

        helpCommandInfo.documentation = command.infos?.documentation;

        return helpCommandInfo;
    }
    async getAllCommands(): Promise<HelpCommandInfo[]> {
        return Client.getCommands().map(this._transformCommandInfos);
    }

    authTierFilter =
        (authTier: AuthenticationTier) =>
        (c: HelpCommandInfo): boolean =>
            authTier <= c.authTier;
    orgTeamFilter =
        (orgTeams: OrgTeam[]) =>
        (c: HelpCommandInfo): boolean =>
            Boolean(c.orgTeams.length) && orgTeams.some(ot => c.orgTeams.includes(ot));

    async getFilteredCommandByAuthTier(authTier: AuthenticationTier): Promise<HelpCommandInfo[]> {
        return (await this.getAllCommands()).filter(this.authTierFilter(authTier));
    }

    async getFilteredCommandByOrgTeams(orgTeams: OrgTeam[]): Promise<HelpCommandInfo[]> {
        return (await this.getAllCommands()).filter(this.orgTeamFilter(orgTeams));
    }

    async getFilteredCommandByAuthTierAndOrgTeams(
        authTier: AuthenticationTier,
        orgTeams: OrgTeam[]
    ): Promise<HelpCommandInfo[]> {
        const allCommands = await this.getAllCommands();
        const authTierFilter = this.authTierFilter(authTier);
        const orgTeamFilter = this.orgTeamFilter(orgTeams);
        return allCommands.filter(c => authTierFilter(c) || orgTeamFilter(c));
    }
}
