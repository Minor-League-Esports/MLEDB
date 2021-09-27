"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReactionCollectorHelper = void 0;
const index_1 = require("./index");
// TODO: Make this take in a message for context that is not the initiator
const ReactionCollectorHelper = (args, opts = index_1.defaultOptions, func) => {
    return async (...iArgs) => {
        var _a;
        const context = args.initiator.channel;
        let result = await func(...iArgs);
        if (typeof result[0] === "boolean") {
            if (result[0])
                result = [index_1.CollectorHelperExitStatus.SUCCESS, result[1]];
            else
                result = [index_1.CollectorHelperExitStatus.FAIL, result[1]];
        }
        switch (result[0]) {
            case index_1.CollectorHelperExitStatus.FAIL:
                await context.send(`${(_a = result[1]) !== null && _a !== void 0 ? _a : ""} Please try again, or enter \`cancel\`.`);
                if (opts.resetTimerOnFail) {
                    args.collector.resetTimer();
                }
                break;
            case index_1.CollectorHelperExitStatus.WAIT:
                if (result[1])
                    await context.send(`${result[1]}`);
                if (opts.resetTimerOnWait) {
                    args.collector.resetTimer();
                }
                break;
            case index_1.CollectorHelperExitStatus.SUCCESS:
                if (result[1])
                    await context.send(`${result[1]}`);
                args.collector.stop();
                break;
            case index_1.CollectorHelperExitStatus.DIE:
                if (result[1])
                    await context.send(`${result[1]}`);
                args.collector.stop(result[0]);
                break;
        }
    };
};
exports.ReactionCollectorHelper = ReactionCollectorHelper;
