import {Channel, Collector, Message, TextChannel} from "discord.js";
import {CommandMessage} from "@typeit/discord";

export interface CollectorHelperArgs {
    collector: Collector<any, any>,
    initiator: CommandMessage
}

export interface CollectorHelperOptions {
    resetTimerOnFail: boolean
}

const defaultOptions: CollectorHelperOptions = {
    resetTimerOnFail: true
}

export const MessageCollectorHelper = (args: CollectorHelperArgs, opts: CollectorHelperOptions = defaultOptions, func: (...args: any[]) => [boolean, string?] | Promise<[boolean,string?]>): (...args: any[]) => void => {
    return async (...iArgs) => {
        let context: TextChannel;
        if(iArgs[0] instanceof Message) {
            const message = <Message> iArgs[0];
            if(message.content === "cancel"){
                await message.reply("Canceled.");
                args.collector.stop();
                return;
            }
            // Do message-y stuff here
            context = <TextChannel>message.channel;
        } else {
            context = <TextChannel>args.initiator.channel;
        }

        const result = await func(...iArgs);

        if(!result[0] && opts.resetTimerOnFail){
            await context.send(`${result[1] ?? ""} Please try again, or enter \`cancel\`.`);
            args.collector.resetTimer();
        }
        if(result[1]){
            args.collector.stop();
        }
    }
}