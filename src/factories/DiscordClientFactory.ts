import {Client} from "@typeit/discord";
import {fileExtension} from "../constants";
import config from "config";

export async function getDiscordClient(): Promise<Client> {

    const botName = config.get("bot.name");
    if (config.get("bot.token") && process.env["enable_bot"]) {
        let client: Client;
        if (botName) {
            client = new Client({
                classes: [
                    `${__dirname}/../bot/${botName}.bot${fileExtension}`
                ],
                silent: false,
                variablesChar: ":"
            });
            await client.login(config.get("bot.token"));

            const clearStatus = async () => {
                await client?.user?.setPresence({status: "invisible"});

                process.kill(process.pid, "SIGUSR2");
            };
            process.once("beforeExit", clearStatus);
            process.once("disconnect", clearStatus);
            process.once("SIGUSR2", clearStatus);
            process.once("SIGHUP", clearStatus);
            process.once("SIGINT", clearStatus);
            process.once("SIGTERM", clearStatus);
        } else{
            client = new Client({
                classes: [],
                silent: false,
                variablesChar: ":"
            });
            await client.login(config.get("bot.token"));
        }
        return client;
    }
    throw new Error("Missing bot name or access token!");
}