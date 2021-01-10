import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {Player} from "../../../models/db/Player/Player.type";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {MikroORM, RequestContext} from "@mikro-orm/core";
import {injectable} from "inversify";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {IAuthenticationService} from "../../../services/Authentication/AuthenticationService";
import {RequestContextGuard} from "../../guards/RequestContextGuard";

@injectable()
export abstract class WhoAmICommand {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.AuthenticationService) authService: IAuthenticationService;

    @Command("whoami")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER)
    )
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER,
        description:"Returns MLEID for a user",
    })
    @MLECommand()
    async whoami(command: CommandMessage) {
        try {
            const player = await this.playerService.getPlayerByDiscordId(command.author.id);
            await command.reply(`You are ${player.name} and your MLEID is ${player.mleid}. Your authentication level is ${await this.authService.getPermissionLevelByDiscordId(command.author.id)}`)
        } catch (e) {
            await command.reply("You do not appear to be in MLE!");
            console.log(e);
        }
    }
}