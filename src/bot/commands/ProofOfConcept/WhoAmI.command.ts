import {Command, CommandMessage} from "@typeit/discord";
import {Player} from "../../../models/db/Player/Player.type";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {MikroORM} from "@mikro-orm/core";
import {injectable} from "inversify";
import {IPlayerService} from "../../../services/Player/PlayerService";

@injectable()
export abstract class WhoAmICommand {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("whoami")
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