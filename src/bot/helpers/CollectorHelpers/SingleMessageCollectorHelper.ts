import { TextChannel, Message } from "discord.js";
import { CollectorHelperArgs, CollectorHelperOptions, CollectorHelperFunction, CollectorHelperFunctionOutput, CollectorHelperExitStatus, defaultOptions } from "./index";

export const SingleMessageCollectorHelper = (args: CollectorHelperArgs, opts: CollectorHelperOptions = defaultOptions, func: CollectorHelperFunction): (...args: any[]) => void => {
    return async (...iArgs) => {
        let context: TextChannel;
        if (iArgs[0] instanceof Message) {
            const message = <Message>iArgs[0];
            if (message.content === "cancel") {
                await message.reply("Canceled.");
                args.collector.stop();
                return;
            }
            // Do message-y stuff here
            context = <TextChannel>message.channel;
        } else {
            context = <TextChannel>args.initiator.channel;
        }

        const result: CollectorHelperFunctionOutput = await func(...iArgs);
        // Map booleans to enums so we can use them moving forward
        if (typeof result[0] === "boolean") {
            if (result[0]) result[0] = CollectorHelperExitStatus.SUCCESS;
            else result[0] = CollectorHelperExitStatus.FAIL;
        }

        switch (result[0]) {
            case CollectorHelperExitStatus.FAIL:
                await context.send(`${result[1] ?? ""} Please try again, or enter \`cancel\`.`);
                if (opts.resetTimerOnFail) {
                    args.collector.resetTimer();
                }
                break;
            case CollectorHelperExitStatus.WAIT:
                if (result[1]) await context.send(`${result[1]}`);
                if (opts.resetTimerOnWait) {
                    args.collector.resetTimer();
                }
                break;
            case CollectorHelperExitStatus.SUCCESS:
                if (result[1]) await context.send(`${result[1]}`);
                args.collector.stop();
                break;
        }
    };
};