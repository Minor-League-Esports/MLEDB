import { TextChannel } from "discord.js";
import {
    CollectorHelperArgs,
    CollectorHelperExitStatus,
    CollectorHelperFunction,
    CollectorHelperOptions,
    defaultOptions,
} from "./index";

// TODO: Make this take in a message for context that is not the initiator
export const ReactionCollectorHelper = (
    args: CollectorHelperArgs,
    opts: CollectorHelperOptions = defaultOptions,
    func: CollectorHelperFunction
): ((...args: any[]) => void) => {
    return async (...iArgs) => {
        const context: TextChannel = <TextChannel>args.initiator.channel;

        let result = await func(...iArgs);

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
                args.collector.stop();
                break;
            case CollectorHelperExitStatus.DIE:
                if (result[1]) await context.send(`${result[1]}`);
                args.collector.stop(result[0]);
                break;
        }
    };
};
