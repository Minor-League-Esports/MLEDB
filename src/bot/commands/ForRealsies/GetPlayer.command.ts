import {Command, CommandMessage} from "@typeit/discord";
import {getORM} from "../../../ORMFactory";
import {Player} from "../../../models/Player/Player.type";
import {PlayerHistory} from "../../../models/PlayerHistory/PlayerHistory.type";
import {MLECommand} from "../../helpers/MLECommand";
import {injectable} from "inversify";
import { lazyInject } from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {MikroORM} from "@mikro-orm/core";

@injectable()
export abstract class GetPlayerCommands {
    @lazyInject(TYPES.ORM) orm: MikroORM;

    @Command("player :mleid")
    @MLECommand()
    async hello(command: CommandMessage) {

        const player = await this.orm.em.findOneOrFail(Player, {mleid: command.args["mleid"]})
        await command.reply(`${player.mleid} | ${player.name} | ${player.salary} | ${player.team.name}`);
    }

    @Command("history :mleid")
    @MLECommand()
    async history(command: CommandMessage) {
        const player = await this.orm.em.findOneOrFail(Player, {mleid: command.args["mleid"]})
        const playerHistory = await this.orm.em.find(PlayerHistory, {mleid: command.args["mleid"]});
        let output = `${player.name}, currently of the ${player.team.name}\n`;
        playerHistory.forEach((ph: PlayerHistory) => {
            output += `${ph.timestamp} | ${ph.role} of ${ph.team.name} | ${ph.salary}\n`
        });
        await command.reply(output);
    }

}