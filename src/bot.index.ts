import "reflect-metadata";
import {Client} from "@typeit/discord";
import {initInversify} from "./services/inversify.config";
import {TextChannel} from "discord.js";


async function start(botName: string, botAuthToken: string) {
    console.log("Starting...");
    const client = new Client({
        classes: [
            `${__dirname}/bot/${botName}.bot.ts`
        ],
        silent: false,
        variablesChar: ":"
    });
    await client.login(botAuthToken);
    console.log(`${botName} Bot is ready!`);
    const onlineChannel = <TextChannel>await client.channels.fetch("776250968165318736");
    const onlineMessage = await onlineChannel.messages.fetch("776250990135214100");
    const reaction = await onlineMessage.react("✅")
    const removeReaction = async () => {
        console.log("Removing online reaction");
        await reaction.remove();
        process.kill(process.pid, "SIGUSR2");
    };
    process.once("beforeExit", removeReaction);
    process.once("disconnect", removeReaction);
    process.once("SIGUSR2", removeReaction);
}

if (process.env["bot"]) {
    if (process.env["bot_token"]) {
        initInversify().then(() => {
            console.log("Inversify has initialized");
            start(process.env["bot"] ?? "", process.env["bot_token"] ?? "");
        })
    } else {
        throw new Error("Bot token not found!");
    }
} else {
    throw new Error("Bot name not found!");
}
