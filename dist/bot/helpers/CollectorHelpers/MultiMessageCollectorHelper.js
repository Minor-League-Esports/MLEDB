"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MultiMessageCollectorHelper = void 0;
const index_1 = require("./index");
const ReactionCollectorHelpers_1 = require("./ReactionCollectorHelpers");
const SingleMessageCollectorHelper_1 = require("./SingleMessageCollectorHelper");
class MultiMessageCollectorHelper {
    constructor(initiator) {
        this.defaultFilterFunctions = {
            [index_1.CollectorType.MESSAGE]: (message) => message.author.id === this.authorId && !message.author.bot,
            [index_1.CollectorType.REACTION]: (reaction, user) => {
                return !user.bot;
            }
        };
        this.functions = new Array();
        this.authorId = initiator.author.id;
        this.initiator = initiator;
        this.finalFunction = () => Promise.resolve();
        this.failFunction = () => Promise.resolve();
    }
    add(func, args, opts) {
        const funcPair = Object.assign({
            collectorType: index_1.CollectorType.MESSAGE,
            timeout: 300000,
            max: 0,
            func,
            filter: (m, u) => {
                var _a;
                // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                // @ts-ignore
                const output = this.defaultFilterFunctions[(_a = args === null || args === void 0 ? void 0 : args.collectorType) !== null && _a !== void 0 ? _a : index_1.CollectorType.MESSAGE](m, u);
                return output;
            },
            opts
        }, args);
        this.functions = [funcPair, ...this.functions];
        return this;
    }
    finally(func) {
        this.finalFunction = func;
        return this;
    }
    onFail(func) {
        this.failFunction = func;
        return this;
    }
    start() {
        var _a;
        if (this.functions.length) {
            const funcPair = this.functions.pop();
            if (funcPair) { // If this isn't hit something is very very wrong
                const next = this.next.bind(this);
                const target = (_a = funcPair.collectorTarget) !== null && _a !== void 0 ? _a : this.initiator;
                switch (funcPair.collectorType) {
                    case index_1.CollectorType.MESSAGE:
                    default: {
                        const messageCollector = target.channel.createMessageCollector(funcPair.filter, {
                            time: funcPair.timeout,
                            idle: funcPair.timeout,
                            max: funcPair.max
                        });
                        messageCollector.on("collect", (0, SingleMessageCollectorHelper_1.SingleMessageCollectorHelper)({
                            collector: messageCollector,
                            initiator: this.initiator
                        }, funcPair.opts, funcPair.func));
                        messageCollector.on("end", next);
                        break;
                    }
                    case index_1.CollectorType.REACTION: {
                        const reactionCollector = target.createReactionCollector(funcPair.filter, {
                            time: funcPair.timeout,
                            idle: funcPair.timeout,
                            max: funcPair.max
                        });
                        reactionCollector.on("collect", (0, ReactionCollectorHelpers_1.ReactionCollectorHelper)({
                            collector: reactionCollector,
                            initiator: this.initiator,
                        }, funcPair.opts, funcPair.func));
                        reactionCollector.on("end", next);
                        break;
                    }
                }
            }
        }
        return new Promise(resolve => this.resolve = resolve);
    }
    next(messages, reason) {
        if (messages && Array.from(messages.values()).some((m) => m.content === "cancel") || reason === index_1.CollectorHelperExitStatus.DIE) {
            this.failFunction(messages !== null && messages !== void 0 ? messages : new Map()).then(() => {
                if (!this.functions.length) {
                    this.resolve();
                }
            });
            return;
        }
        if (this.functions.length) {
            this.start.bind(this)();
        }
        else {
            this.finalFunction(messages !== null && messages !== void 0 ? messages : new Map()).then(() => {
                if (!this.functions.length) {
                    this.resolve();
                }
            });
        }
    }
}
exports.MultiMessageCollectorHelper = MultiMessageCollectorHelper;
