"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WaiverQueue = void 0;
const helpers_1 = require("../helpers");
const helpers_2 = require("../helpers");
exports.WaiverQueue = new helpers_1.ScheduledQueue(helpers_2.Jobs.WAIVERS);
// WaiverQueue.queue.add("waiver", {}, {repeat: {cron: "0 16 * * 4"}});
