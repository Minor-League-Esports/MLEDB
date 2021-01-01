import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Client, Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {IHelpCommandService} from "../../../services/HelpCommand/HelpCommandService";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {HelpCommandInfo} from "../../../models/internal/HelpCommandInfo/HelpCommandInfo";
import {MessageEmbed} from "discord.js";
import {RequestContextGuard} from "../../guards/RequestContextGuard";

export abstract class HelpCommand {
    @lazyInject(TYPES.HelpCommandService) helpCommandService: IHelpCommandService;
    @lazyInject(TYPES.AuthenticationService) AuthenticationService: IAuthenticationService;
    @Command("help")
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER,
        description:"Help Menu",
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER)
    )
    @MLECommand()
    async help(command: CommandMessage) {
        console.log(Client.getCommands());
        const permissionLevel = await this.AuthenticationService.getPermissionLevelByDiscordId(command.author.id);
        const output: HelpCommandInfo[] = await this.helpCommandService.getFilteredCommandByAuthTier(permissionLevel);

        const helpEmbed = new MessageEmbed()
            .setColor("#2A4B82")
            .setThumbnail("https://i.imgur.com/6anH1sI.png")
            .setTitle("Command List")
            .setDescription(`All available commands for <@${command.author.id}>`);

        output.forEach(o =>
            helpEmbed.addField(
                `${o.prefix}${o.command} ${o.arguments.map(a => `[${a}]`).join(" ")}`,
                o.description
            ))

        await command.reply(helpEmbed);
    }
}