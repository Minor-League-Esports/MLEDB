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

export type CollectorFinalFunction = (messages: Map<string, Message>) => any;

export class MultiMessageCollectorHelper {
    _channel: TextChannel | DMChannel | NewsChannel;
    _authorId: string;
    _functions: Array<CollectorFunctionFilterPair> = new Array<CollectorFunctionFilterPair>();
    _finalFunction: CollectorFinalFunction;
    _collector: MessageCollector;
    _initiator: CommandMessage

    defaultFilterFunction: CollectorFilterFunction = (message: Message): boolean => message.author.id === this._authorId;

    constructor(initiator: CommandMessage) {
        this._channel = initiator.channel;
        this._authorId = initiator.author.id;
        this._initiator = initiator;
        this._finalFunction = () => {};
    }

    add(func: CollectorHelperFunction, timeout: number = 30000, filterFunction: CollectorFilterFunction = this.defaultFilterFunction): MultiMessageCollectorHelper {
        this._functions = [({func, filter: filterFunction, timeout}), ...this._functions];
        return this;
    }

    finally(func: CollectorFinalFunction) {
        this._finalFunction = func;
    }

    start(...args: any[]) {
        if (this._functions.length) {
            const funcPair = this._functions.pop();
            if (funcPair) { // If this isn't hit something is very very wrong
                this._collector = this._channel.createMessageCollector(funcPair.filter, {time: funcPair.timeout});
                this._collector.on('collect', SingleMessageCollectorHelper({
                    collector: this._collector,
                    initiator: this._initiator
                }, undefined, funcPair.func));
                if(this._functions.length)
                    this._collector.on('end', this._next.bind(this))
                else
                    this._collector.on('end', this._finally.bind(this))
            }
        }
    }

    _finally(messages: Map<string, Message>) {
        if(this._functions.length) {
            if(Array.from(messages.values()).some((m: Message) => m.content === "cancel")) {
                return;
            }
            this.start.bind(this)();
        } else {
            this._finalFunction(messages);
        }
    }

    _next(messages: Map<string, Message>) {
        if(Array.from(messages.values()).some((m: Message) => m.content === "cancel")) {
            return;
        }
        this.start.bind(this)();
    }
}

