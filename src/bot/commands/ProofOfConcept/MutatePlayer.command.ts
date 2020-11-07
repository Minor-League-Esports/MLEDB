import {Command, CommandMessage} from "@typeit/discord";
import {getORM} from "../../../ORMFactory";
import {Player} from "../../../models/Player/Player.type";
import {PlayerInput} from "../../../models/Player/Player.inputs";

export abstract class MutatePlayerCommands {
    @Command("change :mleid")
    async hello(command: CommandMessage) {
        try{
            const orm = (await getORM());
            const player = await orm.em.findOneOrFail(Player, {mleid: command.args["mleid"]});
            const playerInput: PlayerInput = new PlayerInput();
            playerInput.mleid = player.mleid;
            playerInput.team = "FA";
            // Violate typing because reasons
            let second_player = Object.assign(player, playerInput);
            await orm.em.persistAndFlush([second_player]);
            await orm.em.persistAndFlush([player]);
            await command.reply("Done.")
        } catch (e) {
            await command.reply("Oopsie woopsie I did a fucky wucky");
            console.log(e);
        }
    }
}