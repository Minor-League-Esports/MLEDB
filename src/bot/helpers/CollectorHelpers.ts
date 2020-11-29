import {Collector, DMChannel, Message, MessageCollector, NewsChannel, TextChannel} from "discord.js";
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

export type CollectorHelperFunctionOutput =
    [boolean, string?]
    | [CollectorHelperExitStatus, string?];
export type CollectorHelperFunction = (...args: any[]) => Promise<CollectorHelperFunctionOutput> | CollectorHelperFunctionOutput;
export type CollectorFilterFunction = (message: Message) => boolean;

export enum CollectorHelperExitStatus {
    SUCCESS,
    WAIT,
    FAIL,
}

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
        if (typeof result[0] === 'boolean') {
            if (result[0]) result[0] = CollectorHelperExitStatus.SUCCESS;
            else result[0] = CollectorHelperExitStatus.FAIL;
        }

        switch(result[0]) {
            case CollectorHelperExitStatus.FAIL:
                await context.send(`${result[1] ?? ""} Please try again, or enter \`cancel\`.`);
                if (opts.resetTimerOnFail) {
                    args.collector.resetTimer();
                }
                break;
            case CollectorHelperExitStatus.WAIT:
                if(result[1]) await context.send(`${result[1]}`);
                break;
            case CollectorHelperExitStatus.SUCCESS:
                if(result[1]) await context.send(`${result[1]}`);
                args.collector.stop();
                break;
        }
    }
}

interface CollectorFunctionFilterPair {
    func: CollectorHelperFunction;
    filter: CollectorFilterFunction;
    timeout: number;
}

export class MultiMessageCollectorHelper {
    channel: TextChannel | DMChannel | NewsChannel;
    authorId: string;
    functions: Array<CollectorFunctionFilterPair> = new Array<CollectorFunctionFilterPair>();
    collector: MessageCollector;
    initiator: CommandMessage

    defaultFilterFunction: CollectorFilterFunction = (message: Message): boolean => message.author.id === this.authorId;

    constructor(initiator: CommandMessage) {
        this.channel = initiator.channel;
        this.authorId = initiator.author.id;
        this.initiator = initiator;
    }

    add(func: CollectorHelperFunction, timeout: number = 30000, filterFunction: CollectorFilterFunction = this.defaultFilterFunction): MultiMessageCollectorHelper {
        this.functions = [({func, filter: filterFunction, timeout}), ...this.functions];
        return this;
    }

    start(...args: any[]) {
        if (this.functions.length) {
            const funcPair = this.functions.pop();
            if (funcPair) { // If this isn't hit something is very very wrong
                this.collector = this.channel.createMessageCollector(funcPair.filter, {time: funcPair.timeout});
                this.collector.on('collect', SingleMessageCollectorHelper({
                    collector: this.collector,
                    initiator: this.initiator
                }, undefined, funcPair.func));
                this.collector.on('end', this.next.bind(this))
            }
        }
    }

    next(messages: Map<string, Message>) {
        for (const message of messages.values()) {
            if (message.content === "cancel") {
                return;
            }
        }
        this.start.bind(this)();
    }
}

