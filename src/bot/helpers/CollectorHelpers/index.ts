import { Collector, Message, MessageReaction, User } from "discord.js";

export * from "./MultiMessageCollectorHelper";
export * from "./ReactionCollectorHelpers";
export * from "./SingleMessageCollectorHelper";

export enum CollectorType {
    MESSAGE,
    REACTION,
}

export interface CollectorHelperArgs {
    collector: Collector<any, any>;
    initiator: Message;
}

export interface CollectorHelperOptions {
    resetTimerOnFail?: boolean;
    resetTimerOnWait?: boolean;
}

export const defaultOptions: CollectorHelperOptions = {
    resetTimerOnFail: true,
    resetTimerOnWait: false,
};

export type CollectorHelperFunctionOutput = [boolean, string?] | [CollectorHelperExitStatus, string?];
export type CollectorHelperFunction = (
    ...args: any[]
) => Promise<CollectorHelperFunctionOutput> | CollectorHelperFunctionOutput;
export type CollectorFilterFunction =
    | ((message: Message) => boolean)
    | ((reaction: MessageReaction, user: User) => boolean);

export enum CollectorHelperExitStatus {
    SUCCESS = "SUCCESS",
    WAIT = "WAIT",
    FAIL = "FAIL",
    /**
     * Immediately exit the collector, do not call the .finally function
     */
    DIE = "DIE",
}

export interface CollectorFunctionArgs {
    func: CollectorHelperFunction;
    filter: CollectorFilterFunction;
    timeout: number;
    collectorType?: CollectorType;
    collectorTarget?: Message;
    max?: number;
    opts?: CollectorHelperOptions;
}

export interface CollectorFunctionInputArgs {
    filter?: CollectorFilterFunction;
    timeout?: number;
    collectorType?: CollectorType;
    collectorTarget?: Message;
    max?: number;
}

export type CollectorFinalFunction = (messages: Map<string, Message>) => Promise<any>;
