import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {IPlayerAccountService} from "../../../services/Player/PlayerAccountService";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {Client, Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/Enums/AuthenticationTier";
import {AuthenticationGuard} from "../../helpers/AuthenticationGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {IHelpCommandService} from "../../../services/HelpCommand/HelpCommandService";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";

export abstract class HelpCommand {
    @lazyInject(TYPES.HelpCommandService) helpCommandService: IHelpCommandService;
    @lazyInject(TYPES.AuthenticationService) AuthenticationService: IAuthenticationService;
    @Command("help")
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER,
        description:"Help Menu",
        syntax:"!help"
    })
    @MLECommand()
    async help(command: CommandMessage) {
        console.log(Client.getCommands())
        //command.reply("@Riz#0359 shut up I'm working")
        let output: string = await this.helpCommandService.getFilteredCommandByAuthTier(await this.AuthenticationService.getPermissionLevelByDiscordId(command.author.id));
        // for(const commandInfos of await this.helpCommandService.getAllCommands()) {
        //     //fix this nonsense below.
        //     //if(commandInfos.infos.authTier >= await this.AuthenticationService.getPermissionLevelByDiscordId(command.author.id)){
        //         output += await this.helpCommandService.getFormattedCommand(commandInfos);
        //         output += "\n";
        //    // }
        // }
        output += "```";
        await command.reply(`\n\n${output}`);
    }
}