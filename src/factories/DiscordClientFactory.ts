import {Client} from "@typeit/discord";
import {TextChannel} from "discord.js";
import {fileExtension} from "../constants";

export async function getDiscordClient(): Promise<Client> {
    const botName = process.env["bot"];
    if (process.env["bot_token"]) {
        let client: Client;
        if (botName) {
            client = new Client({
                classes: [
                    `${__dirname}/../bot/${botName}.bot${fileExtension}`
                ],
                silent: false,
                variablesChar: ":"
            });
            await client.login(process.env["bot_token"]);


            console.log(`${botName} Bot is ready!`);


            client.user?.setActivity( {
                name: "Pocket League",
                type: "PLAYING"
            })

            console.log("Status set.")

            const clearStatus = async () => {
                console.log("Removing presence");
                await client?.user?.setPresence({status: "invisible"});

                process.kill(process.pid, "SIGUSR2");
            };
            process.once("beforeExit", clearStatus);
            process.once("disconnect", clearStatus);
            process.once("SIGUSR2", clearStatus);
            process.once("SIGHUP", clearStatus);
            process.once("SIGINT", clearStatus);
            process.once("SIGTERM", clearStatus);
        } else {
            client = new Client({
                classes: [],
                silent: false,
                variablesChar: ":"
            });
            await client.login(process.env["bot_token"]);
        }
        return client;
    }
    throw new Error("Missing bot name or access token!");
}