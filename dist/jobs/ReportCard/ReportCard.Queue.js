"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportCardQueue = void 0;
const helpers_1 = require("../helpers");
const helpers_2 = require("../helpers");
exports.ReportCardQueue = new helpers_1.ScheduledQueue(helpers_2.Jobs.REPORT_CARD);
