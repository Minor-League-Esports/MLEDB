import {CommandMessage} from "@typeit/discord";
import {TextChannel} from "discord.js";
import {TYPES} from "../../services/types";
import {ILogService} from "../../services/Log/LogService";
import {lazyInject} from "../../services/inversify.config";

class LogWrapper {
    @lazyInject(TYPES.LogService) ls: ILogService;
}

let lsWrap: LogWrapper;
export function MLECommand(errorMsg = "Sorry, we've encountered an error"): CallableFunction {

    return (target: any, key: any, descriptor: any) => {
        if(!lsWrap) lsWrap = new LogWrapper();
        const method = descriptor.value;
        descriptor.value = async function (...args: any[]) {
            const message: CommandMessage = <CommandMessage>args[0];
            try {
                const guild = message.channel instanceof TextChannel ? `${message.channel.guild}` : "DMs";
                const channel = message.channel instanceof TextChannel ? `${message.channel.name}` : "DMs";
                await lsWrap.ls.log(JSON.stringify({
                    user: message.author.tag,
                    guild,
                    channel,
                    command: args[0].content
                }), "Command Run");

                const result = await method.apply(this, args);
                return result;
            } catch (e) {
                await message.reply(errorMsg);
                lsWrap.ls.warn(e);
            }
        };
        return descriptor;
    };
}