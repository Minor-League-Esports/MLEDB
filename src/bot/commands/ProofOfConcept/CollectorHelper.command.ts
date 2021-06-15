import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { MLECommand } from "../../helpers/MLECommand";
import {
    CollectorHelperExitStatus,
    CollectorHelperFunctionOutput,
    CollectorType,
    MultiMessageCollectorHelper,
} from "../../helpers/CollectorHelpers";
import { Message, MessageReaction } from "discord.js";

export abstract class CollectorHelperCommand {
    @Command("collectorDebugOne")
    @Guard(AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Debugging command for the collector helper",
        documentation: {
            verboseDescription:
                "Debugging command for the collector helper; allows you to see when different events happen",
        },
    })
    @MLECommand()
    async test(command: CommandMessage): Promise<void> {
        const collector = new MultiMessageCollectorHelper(command);
        const reactFunc = async (reaction: MessageReaction): Promise<CollectorHelperFunctionOutput> => {
            await reaction.message.reply(`You reacted with: ${reaction.emoji}`);
            return [CollectorHelperExitStatus.SUCCESS];
        };
        const func = async (message: Message): Promise<CollectorHelperFunctionOutput> => {
            switch (message.content) {
                case "continue":
                    return [CollectorHelperExitStatus.SUCCESS, "Okay, moving to the next function"];
                case "add":
                    await message.channel.send("Adding another text listener!");
                    collector.add(func);
                    break;
                case "react":
                    await message.channel.send(
                        `Adding another reaction listener! It is listening here: https://discord.com/channels/${
                            message?.guild?.id ?? ""
                        }/${message.channel.id}/${message.id}`
                    );
                    collector.add(reactFunc, {
                        collectorType: CollectorType.REACTION,
                        collectorTarget: message,
                    });
                    break;
                case "kill":
                    return [CollectorHelperExitStatus.DIE, "F"];
            }

            return [CollectorHelperExitStatus.WAIT];
        };
        collector.add(func);
        collector.finally(async (messages: Map<string, Message>) => {
            await Promise.all(Array.from(messages.entries()).map(async m => command.reply(m)));
            await command.reply("This is the following message!");
        });
        await command.reply(`Please say some stuff.
\`\`\`
continue: proceed to next
add: add another copy of the collector function
react: add a reaction collector function
kill: immediately end the collector, and skip the finally function.
\`\`\``);
        collector.start();
    }
}
