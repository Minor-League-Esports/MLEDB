"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EloUpdateQueue = void 0;
const helpers_1 = require("../helpers");
exports.EloUpdateQueue = new helpers_1.ScheduledQueue(helpers_1.Jobs.ELO_UPDATE);
if (process.env.PRODUCTION) {
    exports.EloUpdateQueue.queue.add("repeatable", {}, { repeat: { cron: "0 16 * * 1" } });
}
