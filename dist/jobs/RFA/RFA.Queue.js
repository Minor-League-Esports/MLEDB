"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RFAQueue = void 0;
const helpers_1 = require("../helpers");
const helpers_2 = require("../helpers");
exports.RFAQueue = new helpers_1.ScheduledQueue(helpers_2.Jobs.RFA);
