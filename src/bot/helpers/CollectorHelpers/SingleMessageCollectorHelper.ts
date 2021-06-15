import { Message, TextChannel } from "discord.js";
import {
    CollectorHelperArgs,
    CollectorHelperExitStatus,
    CollectorHelperFunction,
    CollectorHelperFunctionOutput,
    CollectorHelperOptions,
    defaultOptions,
} from "./index";

export const SingleMessageCollectorHelper = (
    args: CollectorHelperArgs,
    opts: CollectorHelperOptions = defaultOptions,
    func: CollectorHelperFunction
): ((...args: any[]) => void) => {
    return async (...iArgs) => {
        let context: TextChannel;
        if (iArgs[0] instanceof Message) {
            const message = <Message>iArgs[0];
            if (message.content === "cancel") {
                await message.reply("Canceled.");
                args.collector.stop(CollectorHelperExitStatus.DIE);
                return;
            }
            // Do message-y stuff here
            context = <TextChannel>message.channel;
        } else {
            context = <TextChannel>args.initiator.channel;
        }

        let result: CollectorHelperFunctionOutput = await func(...iArgs);
        // Map booleans to enums so we can use them moving forward
        if (typeof result[0] === "boolean") {
            if (result[0]) result = [CollectorHelperExitStatus.SUCCESS, result[1]];
            else result = [CollectorHelperExitStatus.FAIL, result[1]];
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
                args.collector.stop(result[0]);
                break;
            case CollectorHelperExitStatus.DIE:
                if (result[1]) await context.send(`${result[1]}`);
                args.collector.stop(result[0]);
                break;
        }
    };
};
