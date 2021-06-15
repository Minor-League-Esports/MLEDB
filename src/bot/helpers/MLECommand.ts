import { CommandMessage } from "@typeit/discord";
import { TextChannel } from "discord.js";
import { TYPES } from "../../services/types";
import { ILogService } from "../../services/Log/LogService";
import { lazyInject } from "../../services/inversify.config";
import { IContextService } from "../../services/Context/ContextService";

class ServiceWrapper {
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.ContextService) cs: IContextService;
}

let serviceWrap: ServiceWrapper;
export function MLECommand(errorMsg = "Sorry, we've encountered an error"): CallableFunction {
    return (target: any, key: any, descriptor: any) => {
        if (!serviceWrap) serviceWrap = new ServiceWrapper();
        const method = descriptor.value;
        descriptor.value = async function (...args: any[]) {
            const message: CommandMessage = <CommandMessage>args[0];
            try {
                let guild, channel;
                if (message.channel instanceof TextChannel) {
                    guild = message.channel.guild.name;
                    channel = message.channel.name;
                    serviceWrap.cs.set("discord:CommandGuild", message.channel.guild);
                    serviceWrap.cs.set("discord:CommandChannel", message.channel);
                } else {
                    guild = "DMs";
                    channel = "DMs";
                }

                await serviceWrap.ls.log(
                    JSON.stringify({
                        user: message.author.tag,
                        guild,
                        channel,
                        command: args[0].content,
                    }),
                    "Command Run"
                );

                const result = await method.apply(this, args);
                return result;
            } catch (e) {
                await message.reply(errorMsg);
                serviceWrap.ls.warn(e);
            }
        };
        return descriptor;
    };
}
