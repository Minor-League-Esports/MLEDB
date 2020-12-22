import {inject, injectable} from "inversify";
import {Client, CommandInfos} from "@typeit/discord";
export interface IHelpCommandService {
	getAllCommands(): Promise<CommandInfos[]>;
	getFormattedCommand(command: CommandInfos): Promise<string>;
	getFilteredCommandByAuthTier(authTier: number) : Promise<string>; //must fix this bs
}
@injectable()
export class HelpCommandService implements IHelpCommandService {
	async getAllCommands(): Promise<CommandInfos[]> {
		return Client.getCommands();
	}
	async getFormattedCommand(command: CommandInfos): Promise<string> {
		if (command.infos.description === undefined){
			return `${command.prefix}${command.commandName} : Ping Riz, he'll fix it.`;
		}

		return `${command.infos.syntax} : ${command.infos.description}`

		//return `${command.prefix}${command.commandName} : ${command.infos.description}.`;
	}

	async getFilteredCommandByAuthTier(authTier: number): Promise<string> {
		let output: string = "```"
		for(const commandInfos of await this.getAllCommands()) {
			if(commandInfos.infos.authTier >= authTier){
				output += await this.getFormattedCommand(commandInfos);
				output += "\n";
			}
		}
		return output;
	}

}