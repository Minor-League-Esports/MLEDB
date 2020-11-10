import { Command, CommandMessage } from "@typeit/discord";
import { Player } from "../../../models/Player/Player.type";
import { getORM } from "../../../ORMFactory";
import {MLECommand} from "../../helpers/MLECommand";

export abstract class GetPlayerSalary {
    @Command("whoami")
    @MLECommand()
    async whoami(command: CommandMessage) {
        try{
            const orm = (await getORM());
            const player = await orm.em.findOneOrFail(Player, {discordId: command.author.id});
            await command.reply(`You are ${player.name} and your MLEID is ${player.mleid}.`)
        } catch (e) {
            await command.reply("You do not appear to be in MLE!");
            console.log(e);
        }
    }
}