import {Command, CommandMessage} from "@typeit/discord";
import {getORM} from "../../../ORMFactory";
import {Player} from "../../../models/Player/Player.type";
import {PlayerHistory} from "../../../models/PlayerHistory/PlayerHistory.type";
import {WithTyping} from "../../WithTyping";

export abstract class GetPlayerCommands {
    @Command("player :mleid")
    @WithTyping()
    async hello(command: CommandMessage) {
        try{
            const orm = (await getORM());
            const player = await orm.em.findOneOrFail(Player, {mleid: command.args["mleid"]})
            await command.reply(`${player.mleid} | ${player.name} | ${player.salary} | ${player.team.name}`);
        } catch (e) {
            await command.reply("Oopsie woopsie I did a fucky wucky");
            console.log(e);
        }
    }
    @Command("history :mleid")
    async history(command: CommandMessage) {
        try {
            const orm = (await getORM());
            const player = await orm.em.findOneOrFail(Player, {mleid: command.args["mleid"]})
            const playerHistory = await orm.em.find(PlayerHistory, {mleid: command.args["mleid"]});
            let output = `${player.name}, currently of the ${player.team.name}\n`;
            playerHistory.forEach((ph: PlayerHistory)=> {
                output += `${ph.timestamp} | ${ph.role} of ${ph.team.name} | ${ph.salary}\n`
            });
            await command.reply(output);
        } catch (e) {
            await command.reply("Oopsie woopsie I did a fucky wucky");
            console.log(e);
        }
    }
    @Command("whoami")
    @WithTyping()
    async whoami(command: CommandMessage) {
        try{
            const orm = (await getORM());
            const player = await orm.em.findOneOrFail(Player, {discordId: command.author.id});
            await command.reply(`You are ${player.name}!`)
        } catch (e) {
            await command.reply("You do not appear to be in MLE!");
            console.log(e);
        }
    }
}