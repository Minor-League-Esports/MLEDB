import {Client} from "@typeit/discord";
import {TextChannel} from "discord.js";

export async function getDiscordClient(): Promise<Client> {
    const botName = process.env["bot"];
    if (process.env["bot_token"]) {
        let client: Client;
        if (botName) {
            client = new Client({
                classes: [
                    `${__dirname}/bot/${botName}.bot.ts`
                ],
                silent: false,
                variablesChar: ":"
            });
            await client.login(process.env["bot_token"]);


            console.log(`${botName} Bot is ready!`);
            const onlineChannel = <TextChannel>await client.channels.fetch("776250968165318736");
            const onlineMessage = await onlineChannel.messages.fetch("776250990135214100");
            const reaction = await onlineMessage.react("✅");

            const removeReaction = async () => {
                console.log("Removing online reaction");
                await reaction.remove();
                process.kill(process.pid, "SIGUSR2");
            };
            process.once("beforeExit", removeReaction);
            process.once("disconnect", removeReaction);
            process.once("SIGUSR2", removeReaction);
            process.once("SIGHUP", removeReaction);
            process.once("SIGINT", removeReaction);
        } else {
            client = new Client({
                classes: [
                ],
                silent: false,
                variablesChar: ":"
            });
            await client.login(process.env["bot_token"]);
        }
        return client;
    }
    throw new Error("Missing bot name or access token!");
}