import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {MLECommand} from "../../helpers/MLECommand";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    MultiMessageCollectorHelper
} from "../../helpers/CollectorHelpers";
import {Message} from "discord.js";

export abstract class CollectorHelperCommand {
    @Command("collectorDebugOne")
    @Guard(AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Lists all files in bucket",
    })
    @MLECommand()
    async test(command: CommandMessage) {
        const collector = new MultiMessageCollectorHelper(command);
        collector.add(
            async (message: Message): Promise<CollectorHelperFunctionOutput> => {
                if(message.content === "continue")
                    return [CollectorHelperExitStatus.SUCCESS, "Okay, there should be 1 message following this"];
                return [CollectorHelperExitStatus.WAIT];
            }
        )
        collector.finally(
            async (messages: Map<string, Message>) => {
                await Promise.all(Array.from(messages.entries()).map(async m => command.reply(m)))
                await command.reply("This is the following message!");
            }
        )
        await command.reply("Please say some stuff, and then say `continue` to proceed");
        collector.start();

    }
}
