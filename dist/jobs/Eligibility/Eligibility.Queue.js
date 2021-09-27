"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EligibilityQueue = void 0;
const helpers_1 = require("../helpers");
exports.EligibilityQueue = new helpers_1.ScheduledQueue(helpers_1.Jobs.ELIGIBILITY);
