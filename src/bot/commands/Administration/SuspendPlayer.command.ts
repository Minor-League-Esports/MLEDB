import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {MLECommand} from "../../helpers/MLECommand";
import {RFAQueue} from "../../../jobs/RFA/RFA.Queue";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {TYPES} from "../../../services/types";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    MultiMessageCollectorHelper
} from "../../helpers/CollectorHelpers";
import {Message} from "discord.js";

export abstract class SuspendPlayerCommand {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;


    @Command("suspend :mleid")
    @Guard(AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Move a player to RFA until noon ET on the specified date"
    })
    @MLECommand()
    async suspendPlayer(command: CommandMessage): Promise<void> {
        if(!command.args["mleid"]) {
            await command.reply("Please include the mleid of the player you would like to suspend");
            return;
        }
        if(!command.args["mleid"].toString().match(/^[\d]{5}$/)) {
            await command.reply("Please ensure the mleid is a 5 digit number");
            return;
        }
        const mleid = parseInt(command.args["mleid"]);
        const player = await this.playerService.getPlayerByMLEID(mleid);
        const collector = new MultiMessageCollectorHelper(command);
        collector.add(
            async (m: Message): Promise<CollectorHelperFunctionOutput> => {
                if(m.content.toLowerCase() === "yes") return [CollectorHelperExitStatus.SUCCESS, `Please wait... Applying suspension to ${player.name}.`];
                // TODO: Change to .DIE after #97 is complete
                else return [CollectorHelperExitStatus.FAIL, "`Yes` or `Cancel` required."];
            }
        ).finally(async () => {
            await RFAQueue.queue.add("rfa", {mleid: player.mleid}, {delay: 1000});
            await command.reply("Suspension applied...");
        });
        await command.reply(`Are you sure you would like to suspend ${player.name} of the ${player.team.name}?`);
        collector.start();
    }
}