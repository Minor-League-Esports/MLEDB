import {Client} from "@typeit/discord";

async function start() {
    const client = new Client({
        classes: [
            `${__dirname}/bot/**/*bot.ts`
        ],
        silent: false,
        variablesChar: ":"
    });
    await client.login("Nzc0MDk5NDY1MDc3NTIyNDUy.X6S2Tg.39ZcV3V4YaXm7zfZKZSdk2-5GUQ");
    console.log("Bot is ready!");
}
console.log(process.version)
start();