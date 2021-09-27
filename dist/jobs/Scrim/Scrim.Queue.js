"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScrimQueue = void 0;
const helpers_1 = require("../helpers");
exports.ScrimQueue = new helpers_1.ScheduledQueue(helpers_1.Jobs.SCRIMS);
