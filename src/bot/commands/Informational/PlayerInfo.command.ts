import {Command, CommandMessage, Infos} from "@typeit/discord";
import {Player} from "../../../models/db/Player/Player.type";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {MikroORM} from "@mikro-orm/core";
import {injectable} from "inversify";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";

@injectable()
export abstract class WhoAmICommand {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("salary")
    @Infos({
        authTier:AuthenticationTier.PLAYER, //assign an authentication tier for command
        description:"Returns Player Salary Card and Information", //a short description of the command
    })
    @MLECommand()
    async salary(command: CommandMessage) {
        try {
            const player = await this.playerService.getPlayerByDiscordId(command.author.id);

            await command.reply(`You are ${player.name} and your MLEID is ${player.mleid}.`)
        } catch (e) {
            await command.reply(`You do not appear to be a Free Agent in MLE. Please note that once you apply for
             Free Agency, you won't appear in the Player Directory until we process your application.
            Please apply for Free Agency using the app in <#435916842343727106>.`);
            console.log(e);
        }
    }
}