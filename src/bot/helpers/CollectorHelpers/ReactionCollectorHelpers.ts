import { Message, TextChannel } from "discord.js";
import { CollectorHelperArgs, CollectorHelperExitStatus, CollectorHelperFunction, CollectorHelperOptions, defaultOptions } from ".";

// TODO: Make this take in a message for context that is not the initiator
export const ReactionCollectorHelper = (args: CollectorHelperArgs, opts: CollectorHelperOptions = defaultOptions, func: CollectorHelperFunction, callback: (...args: any[]) => any): (...args: any[]) => void => {
    console.log("ALPHA")
    return async (...iArgs) => {
        console.log("OMEGA")
        const context: TextChannel = <TextChannel>args.initiator.channel;

        const result = await func(...iArgs);

        if (typeof result[0] === 'boolean') {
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
                break;
            case CollectorHelperExitStatus.SUCCESS:
                if (result[1]) await context.send(`${result[1]}`);
                args.collector.stop();
                callback();
                break;
        }
    }

}