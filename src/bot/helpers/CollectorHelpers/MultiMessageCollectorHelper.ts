import { CommandMessage } from "@typeit/discord";
import { TextChannel, DMChannel, NewsChannel, MessageCollector, ReactionCollector, Message, MessageReaction, User } from "discord.js";
import { CollectorFilterFunction, CollectorHelperFunction, CollectorFunctionArgs, CollectorType, CollectorFunctionInputArgs } from ".";
import { ReactionCollectorHelper } from "./ReactionCollectorHelpers";
import { SingleMessageCollectorHelper } from "./SingleMessageCollectorHelper";


export class MultiMessageCollectorHelper {
    channel: TextChannel | DMChannel | NewsChannel;
    authorId: string;
    functions: Array<CollectorFunctionArgs> = new Array<CollectorFunctionArgs>();
    collector: MessageCollector | ReactionCollector;
    initiator: Message;


    defaultFilterFunctions = {
        [CollectorType.MESSAGE]: (message: Message): boolean => message.author.id === this.authorId,
        [CollectorType.REACTION]: (reaction: MessageReaction, user: User) => { console.log(" I AM THE GREAT FILTER "); return true }
    }

    constructor(initiator: Message) {
        this.channel = initiator.channel;
        this.authorId = initiator.author.id;
        this.initiator = initiator;
    }


    add(func: CollectorHelperFunction, args?: CollectorFunctionInputArgs): MultiMessageCollectorHelper {
        const funcPair: CollectorFunctionArgs = Object.assign({
            collectorType: CollectorType.MESSAGE,
            timeout: 300000,
            func,
            filter: this.defaultFilterFunctions[args?.collectorType ?? CollectorType.MESSAGE]
        }, args)
        this.functions = [funcPair, ...this.functions];
        return this;
    }

    start(...args: any[]) {
        if (this.functions.length) {
            const funcPair = this.functions.pop();
            if (funcPair) { // If this isn't hit something is very very wrong
                const next = this.next.bind(this);
                switch (funcPair.collectorType) {
                    case CollectorType.MESSAGE:
                    default:
                        this.collector = this.channel.createMessageCollector(funcPair.filter, { time: funcPair.timeout });
                        this.collector.on('collect', SingleMessageCollectorHelper({
                            collector: this.collector,
                            initiator: this.initiator
                        }, undefined, funcPair.func));
                        this.collector.on("end", next)
                        break;
                    case CollectorType.REACTION:
                        const target = funcPair.collectorTarget ?? this.initiator;
                        this.collector = target.createReactionCollector(funcPair.filter, { time: funcPair.timeout });
                        this.collector.on('collect', ReactionCollectorHelper({
                            collector: this.collector,
                            initiator: this.initiator,
                        }, undefined, funcPair.func, next));
                        break;
                }



            }
        }
    }

    next(messages?: Map<string, Message>) {
        if (messages) {
            for (const message of messages.values()) {
                if (message.content === "cancel") {
                    return;
                }
            }
        }
        this.start.bind(this)();
    }
}

