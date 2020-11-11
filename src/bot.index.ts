import {Client} from "@typeit/discord";
import {initInversify} from "./services/inversify.config";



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
}
if(process.env["bot"]){
    if(process.env["bot_token"]){
        initInversify().then(()=>{
            console.log("Inversify has initialized");
            start(process.env["bot"]?? "", process.env["bot_token"]?? "");
        })
    } else {
        throw new Error("Bot token not found!");
    }
} else {
    throw new Error("Bot name not found!");
}
