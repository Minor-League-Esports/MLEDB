import { Message, MessageReaction, User } from "discord.js";
import {
    CollectorFilterFunction,
    CollectorFinalFunction,
    CollectorFunctionArgs,
    CollectorFunctionInputArgs,
    CollectorHelperExitStatus,
    CollectorHelperFunction,
    CollectorHelperOptions,
    CollectorType,
} from "./index";
import { ReactionCollectorHelper } from "./ReactionCollectorHelpers";
import { SingleMessageCollectorHelper } from "./SingleMessageCollectorHelper";

export class MultiMessageCollectorHelper {
    private readonly authorId: string;
    defaultFilterFunctions: Record<CollectorType, CollectorFilterFunction> = {
        [CollectorType.MESSAGE]: (message: Message): boolean =>
            message.author.id === this.authorId && !message.author.bot,
        [CollectorType.REACTION]: (reaction: MessageReaction, user: User): boolean => {
            return !user.bot;
        },
    };
    private functions: Array<CollectorFunctionArgs> = new Array<CollectorFunctionArgs>();
    private finalFunction: CollectorFinalFunction;
    private failFunction: CollectorFinalFunction;
    private readonly initiator: Message;
    private resolve: () => void;

    constructor(initiator: Message) {
        this.authorId = initiator.author.id;
        this.initiator = initiator;
        this.finalFunction = () => Promise.resolve();
        this.failFunction = () => Promise.resolve();
    }

    add(
        func: CollectorHelperFunction,
        args?: CollectorFunctionInputArgs,
        opts?: CollectorHelperOptions
    ): MultiMessageCollectorHelper {
        const funcPair: CollectorFunctionArgs = Object.assign(
            {
                collectorType: CollectorType.MESSAGE,
                timeout: 300000,
                max: 0,
                func,
                filter: (m: Message | MessageReaction, u?: User) => {
                    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                    // @ts-ignore
                    const output = this.defaultFilterFunctions[args?.collectorType ?? CollectorType.MESSAGE](m, u);
                    return output;
                },
                opts,
            },
            args
        );
        this.functions = [funcPair, ...this.functions];
        return this;
    }

    finally(func: CollectorFinalFunction): MultiMessageCollectorHelper {
        this.finalFunction = func;
        return this;
    }

    onFail(func: CollectorFinalFunction): MultiMessageCollectorHelper {
        this.failFunction = func;
        return this;
    }

    start(): Promise<void> {
        if (this.functions.length) {
            const funcPair = this.functions.pop();
            if (funcPair) {
                // If this isn't hit something is very very wrong
                const next = this.next.bind(this);
                const target = funcPair.collectorTarget ?? this.initiator;
                switch (funcPair.collectorType) {
                    case CollectorType.MESSAGE:
                    default: {
                        const messageCollector = target.channel.createMessageCollector(funcPair.filter, {
                            time: funcPair.timeout,
                            idle: funcPair.timeout,
                            max: funcPair.max,
                        });
                        messageCollector.on(
                            "collect",
                            SingleMessageCollectorHelper(
                                {
                                    collector: messageCollector,
                                    initiator: this.initiator,
                                },
                                funcPair.opts,
                                funcPair.func
                            )
                        );
                        messageCollector.on("end", next);
                        break;
                    }
                    case CollectorType.REACTION: {
                        const reactionCollector = target.createReactionCollector(funcPair.filter, {
                            time: funcPair.timeout,
                            idle: funcPair.timeout,
                            max: funcPair.max,
                        });
                        reactionCollector.on(
                            "collect",
                            ReactionCollectorHelper(
                                {
                                    collector: reactionCollector,
                                    initiator: this.initiator,
                                },
                                funcPair.opts,
                                funcPair.func
                            )
                        );
                        reactionCollector.on("end", next);
                        break;
                    }
                }
            }
        }
        return new Promise(resolve => (this.resolve = resolve));
    }

    next(messages: Map<string, Message>, reason: string): void {
        if (
            (messages && Array.from(messages.values()).some((m: Message) => m.content === "cancel")) ||
            reason === CollectorHelperExitStatus.DIE
        ) {
            this.failFunction(messages ?? new Map<string, Message>()).then(() => {
                if (!this.functions.length) {
                    this.resolve();
                }
            });
            return;
        }
        if (this.functions.length) {
            this.start.bind(this)();
        } else {
            this.finalFunction(messages ?? new Map<string, Message>()).then(() => {
                if (!this.functions.length) {
                    this.resolve();
                }
            });
        }
    }
}
