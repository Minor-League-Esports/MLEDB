import {
    DMChannel,
    Message,
    MessageCollector,
    MessageReaction,
    NewsChannel,
    ReactionCollector,
    TextChannel, User
} from "discord.js";
import {
    CollectorFunctionArgs,
    CollectorFunctionInputArgs,
    CollectorFinalFunction,
    CollectorHelperOptions,
    CollectorHelperExitStatus,
    CollectorHelperFunction,
    CollectorType
} from "./index";
import {ReactionCollectorHelper} from "./ReactionCollectorHelpers";
import {SingleMessageCollectorHelper} from "./SingleMessageCollectorHelper";
import {CommandMessage} from "@typeit/discord";


export class MultiMessageCollectorHelper {
    private channel: TextChannel | DMChannel | NewsChannel;
    private readonly authorId: string;
    defaultFilterFunctions = {
        [CollectorType.MESSAGE]: (message: Message): boolean => message.author.id === this.authorId,
        [CollectorType.REACTION]: (reaction: MessageReaction, user: User): boolean => {
            return !user.bot;
        }
    }
    private functions: Array<CollectorFunctionArgs> = new Array<CollectorFunctionArgs>();
    private collector: MessageCollector | ReactionCollector;
    private finalFunction: CollectorFinalFunction;
    private readonly initiator: CommandMessage;

    constructor(initiator: CommandMessage) {
        this.channel = initiator.channel;
        this.authorId = initiator.author.id;
        this.initiator = initiator;
        this.finalFunction = () => {
        };
    }


    add(func: CollectorHelperFunction, args?: CollectorFunctionInputArgs, opts?: CollectorHelperOptions): MultiMessageCollectorHelper {
        const funcPair: CollectorFunctionArgs = Object.assign({
            collectorType: CollectorType.MESSAGE,
            timeout: 300000,
            func,
            filter: this.defaultFilterFunctions[args?.collectorType ?? CollectorType.MESSAGE],
            opts
        }, args);
        this.functions = [funcPair, ...this.functions];
        return this;
    }

    finally(func: CollectorFinalFunction): void {
        this.finalFunction = func;
    }

    start(): void {
        if (this.functions.length) {
            const funcPair = this.functions.pop();
            if (funcPair) { // If this isn't hit something is very very wrong
                const next = this.next.bind(this);
                const target = funcPair.collectorTarget ?? this.initiator;
                switch (funcPair.collectorType) {
                    case CollectorType.MESSAGE:
                    default:
                        this.collector = this.channel.createMessageCollector(funcPair.filter, {time: funcPair.timeout});
                        this.collector.on("collect", SingleMessageCollectorHelper({
                            collector: this.collector,
                            initiator: this.initiator
                        }, funcPair.opts, funcPair.func));
                        this.collector.on("end", next);
                        break;
                    case CollectorType.REACTION:
                        this.collector = target.createReactionCollector(funcPair.filter, {time: funcPair.timeout});
                        this.collector.on("collect", ReactionCollectorHelper({
                            collector: this.collector,
                            initiator: this.initiator,
                        }, funcPair.opts, funcPair.func));
                        this.collector.on("end", next);
                        break;
                }
            }
        }
    }

    next(messages: Map<string, Message>, reason: string): void {
        if (messages && Array.from(messages.values()).some((m: Message) => m.content === "cancel") || reason === CollectorHelperExitStatus.DIE) {
            return;
        }
        if (this.functions.length) {
            this.start.bind(this)();
        } else {
            this.finalFunction(messages ?? new Map<string, Message>());
        }
    }
}

