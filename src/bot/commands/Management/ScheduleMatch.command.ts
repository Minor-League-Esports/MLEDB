import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {MLECommand} from "../../helpers/MLECommand";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {RequestContextGuard} from "../../guards/RequestContextGuard";

export abstract class HelpCommand {
    @lazyInject(TYPES.AuthenticationService) AuthenticationService: IAuthenticationService;

    @Command("schedule")
    @Infos({
        authTier:AuthenticationTier.CAPTAIN,
        description:"Schedule a Match",
    })
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.CAPTAIN)
    )
    @MLECommand()
    async help(command: CommandMessage): Promise<void> {
        const permissionLevel = await this.AuthenticationService.getPermissionLevelByDiscordId(command.author.id);

        command.reply("scheduling");
    }
}