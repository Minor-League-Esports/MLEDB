import { Collector, Message, MessageReaction, User } from "discord.js";

export * from "./MultiMessageCollectorHelper";
export * from "./ReactionCollectorHelpers";
export * from "./SingleMessageCollectorHelper";

export enum CollectorType {
    MESSAGE,
    REACTION
}

export interface CollectorHelperArgs {
    collector: Collector<any, any>,
    initiator: Message,
}

export interface CollectorHelperOptions {
    resetTimerOnFail?: boolean
    resetTimerOnWait?: boolean
}

export const defaultOptions: CollectorHelperOptions = {
    resetTimerOnFail: true,
    resetTimerOnWait: false
};

export type CollectorHelperFunctionOutput =
    [boolean, string?]
    | [CollectorHelperExitStatus, string?];
export type CollectorHelperFunction = (...args: any[]) => Promise<CollectorHelperFunctionOutput> | CollectorHelperFunctionOutput;
export type CollectorFilterFunction = (((message: Message) => boolean) | ((reaction: MessageReaction, user: User) => boolean));

export enum CollectorHelperExitStatus {
    SUCCESS,
    WAIT,
    FAIL,
}


export interface CollectorFunctionArgs {
    func: CollectorHelperFunction;
    filter: CollectorFilterFunction;
    timeout: number;
    collectorType?: CollectorType;
    collectorTarget?: Message;
    resetTimerOnFail?: boolean;
    resetTimerOnWait?: boolean;
}

export interface CollectorFunctionInputArgs {
    filter?: CollectorFilterFunction;
    timeout?: number;
    collectorType?: CollectorType;
    collectorTarget?: Message;
}

export type CollectorFinalFunction = (messages: Map<string, Message>) => any;