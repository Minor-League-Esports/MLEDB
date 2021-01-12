import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {MLECommand} from "../../helpers/MLECommand";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    CollectorType,
    MultiMessageCollectorHelper
} from "../../helpers/CollectorHelpers";
import {Message, MessageReaction} from "discord.js";

export abstract class CollectorHelperCommand {

    @Command("collectorDebugOne")
    @Guard(AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Test command for the collector helper",
    })
    @MLECommand()
    async test(command: CommandMessage): Promise<void> {
        const collector = new MultiMessageCollectorHelper(command);
        const reactFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            await reaction.message.reply(`You reacted with: ${reaction.emoji}`);
            return [CollectorHelperExitStatus.SUCCESS];
        };
        const func = async (message: Message): Promise<CollectorHelperFunctionOutput> => {
            if(message.content === "continue"){
                return [CollectorHelperExitStatus.SUCCESS, "Okay, there should be 1 message following this"];
            } else if (message.content === "add") {
                collector.add(func);
            } else if (message.content === "react") {
                collector.add(reactFunc, {
                    collectorType: CollectorType.REACTION,
                    collectorTarget: message
                });
            }
            return [CollectorHelperExitStatus.WAIT];
        };
        collector.add(
            func
        );
        collector.finally(
            async (messages: Map<string, Message>) => {
                await Promise.all(Array.from(messages.entries()).map(async m => command.reply(m)));
                await command.reply("This is the following message!");
            }
        );
        await command.reply("Please say some stuff.\n```continue: proceed to next\nadd: add another copy of the collector function\nreact: add a reaction collector function```");
        collector.start();

    }
}
