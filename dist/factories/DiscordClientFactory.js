"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDiscordClient = void 0;
const discord_1 = require("@typeit/discord");
const constants_1 = require("../constants");
async function getDiscordClient() {
    const botName = process.env["bot"];
    if (process.env["bot_token"]) {
        let client;
        if (botName) {
            client = new discord_1.Client({
                classes: [
                    `${__dirname}/../bot/${botName}.bot${constants_1.fileExtension}`
                ],
                silent: false,
                variablesChar: ":"
            });
            await client.login(process.env["bot_token"]);
            const clearStatus = async () => {
                var _a;
                await ((_a = client === null || client === void 0 ? void 0 : client.user) === null || _a === void 0 ? void 0 : _a.setPresence({ status: "invisible" }));
                process.kill(process.pid, "SIGUSR2");
            };
            process.once("beforeExit", clearStatus);
            process.once("disconnect", clearStatus);
            process.once("SIGUSR2", clearStatus);
            process.once("SIGHUP", clearStatus);
            process.once("SIGINT", clearStatus);
            process.once("SIGTERM", clearStatus);
        }
        else {
            client = new discord_1.Client({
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
exports.getDiscordClient = getDiscordClient;
