"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SingleMessageCollectorHelper = void 0;
const discord_js_1 = require("discord.js");
const index_1 = require("./index");
const SingleMessageCollectorHelper = (args, opts = index_1.defaultOptions, func) => {
    return async (...iArgs) => {
        var _a;
        let context;
        if (iArgs[0] instanceof discord_js_1.Message) {
            const message = iArgs[0];
            if (message.content === "cancel") {
                await message.reply("Canceled.");
                args.collector.stop(index_1.CollectorHelperExitStatus.DIE);
                return;
            }
            // Do message-y stuff here
            context = message.channel;
        }
        else {
            context = args.initiator.channel;
        }
        let result = await func(...iArgs);
        // Map booleans to enums so we can use them moving forward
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
                args.collector.stop(result[0]);
                break;
            case index_1.CollectorHelperExitStatus.DIE:
                if (result[1])
                    await context.send(`${result[1]}`);
                args.collector.stop(result[0]);
                break;
        }
    };
};
exports.SingleMessageCollectorHelper = SingleMessageCollectorHelper;
