import { Command, CommandMessage } from "@typeit/discord";
import { Player } from "../../../models/Player/Player.type";
import {MLECommand} from "../../helpers/MLECommand";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {MikroORM} from "@mikro-orm/core";
import {injectable} from "inversify";

@injectable()
export abstract class GetPlayerSalary {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    @Command("whoami")
    @MLECommand()
    async whoami(command: CommandMessage) {
        try{
            const player = await this.orm.em.findOneOrFail(Player, {discordId: command.author.id});
            await command.reply(`You are ${player.name} and your MLEID is ${player.mleid}.`)
        } catch (e) {
            await command.reply("You do not appear to be in MLE!");
            console.log(e);
        }
    }
}