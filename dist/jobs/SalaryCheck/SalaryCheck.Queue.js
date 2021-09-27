"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SalaryCheckQueue = void 0;
const helpers_1 = require("../helpers");
const _SalaryCheckQueue = new helpers_1.ScheduledQueue(helpers_1.Jobs.SALARY_UPDATE);
exports.SalaryCheckQueue = _SalaryCheckQueue.queue;
// TODO: change this to be time zone accurate
// needs to fire at 10am and 10pm Eastern
// currently it's in UTC
// Disable when not on production to save our poor home PCs
if (process.env.PRODUCTION) {
    exports.SalaryCheckQueue.add("salarycheck", {}, { repeat: { cron: "0 1 * * *" } });
}
