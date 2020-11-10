import {Client} from "@typeit/discord";

async function start(botName: string, botAuthToken: string) {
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
        start(process.env["bot"], process.env["bot_token"]);
    } else {
        throw new Error("Bot token not found!");
    }
} else {
    throw new Error("Bot name not found!");
}
