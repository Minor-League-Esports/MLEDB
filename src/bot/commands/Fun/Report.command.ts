import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {MLECommand} from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { IAuthenticationService } from "../../../services/Authentication/AuthenticationService";
import { Unicode } from "../../../models/db/Enums/Unicode";
import { MessageEmbed } from "discord.js";

export abstract class StartScrimCommand {
    @lazyInject(TYPES.AuthenticationService) authenticationService: IAuthenticationService;

    @Command("report")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER),
        RateLimitGuard("report", 10)
    )
    @Infos({
        authTier: AuthenticationTier.COMMUNITY_MEMBER
    })
    @MLECommand()
    async report(command: CommandMessage): Promise<void> {
        const authTier = await this.authenticationService.getPermissionLevelForDiscordUser(command.author);

        if (authTier === AuthenticationTier.ADMIN) {
            await command.react(Unicode.CHECKMARK_GREEN);
        }

        const embed = new MessageEmbed()
            .setTitle('test')
            .setDescription('Test [url](https://google.com)');

        await command.reply(embed)
    }
}
