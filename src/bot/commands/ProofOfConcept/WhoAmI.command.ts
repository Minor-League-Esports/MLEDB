import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {Player} from "../../../models/db/Player/Player.type";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {MikroORM} from "@mikro-orm/core";
import {injectable} from "inversify";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";

@injectable()
export abstract class WhoAmICommand {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("whoami")
    @Guard(AuthenticationGuard(AuthenticationTier.COMMUNITY_MEMBER))
    @Infos({
        authTier:AuthenticationTier.COMMUNITY_MEMBER,
        description:"Returns MLEID for a user",
    })
    @MLECommand()
    async whoami(command: CommandMessage) {
        try {
            const player = await this.playerService.getPlayerByDiscordId(command.author.id);
            await command.reply(`You are ${player.name} and your MLEID is ${player.mleid}.`)
        } catch (e) {
            await command.reply("You do not appear to be in MLE!");
            console.log(e);
        }
    }
}