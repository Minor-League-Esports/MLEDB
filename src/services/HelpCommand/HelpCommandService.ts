import {injectable} from "inversify";
import {Client, CommandInfos} from "@typeit/discord";
import {AuthenticationTier} from "../../models/db/Enums/AuthenticationTier";
import {HelpCommandInfo} from "../../models/internal/HelpCommandInfo/HelpCommandInfo";

export interface IHelpCommandService {
	getAllCommands(): Promise<HelpCommandInfo[]>;

	getFilteredCommandByAuthTier(authTier: AuthenticationTier) : Promise<HelpCommandInfo[]>; //must fix this bs
}
@injectable()
export class HelpCommandService implements IHelpCommandService {
    _transformCommandInfos(command:CommandInfos): HelpCommandInfo{
        const helpCommandInfo = new HelpCommandInfo();
        helpCommandInfo.prefix = command.prefix.toString();
        helpCommandInfo.authTier = command.infos?.authTier || AuthenticationTier.ADMIN;
        helpCommandInfo.description = command.infos.description?.toString() || "Ping Riz to add a description here";
        const [commandName, ...args] = command.commandName.toString().split(" :");
        helpCommandInfo.command = commandName;
        helpCommandInfo.arguments = args;

        helpCommandInfo.documentation = {
            verboseDescription: command.infos?.documentation?.verboseDescription.toString(),
            args: command.infos?.documentation?.args
        };

        return helpCommandInfo;
    }
    async getAllCommands(): Promise<HelpCommandInfo[]> {
        return Client.getCommands().map(this._transformCommandInfos);
    }

    async getFilteredCommandByAuthTier(authTier: AuthenticationTier): Promise<HelpCommandInfo[]> {
        return (await this.getAllCommands()).filter(c => authTier <= c.authTier );
    }

}