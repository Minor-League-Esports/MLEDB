import { Jobs, ScheduledQueue } from "../helpers";
const _SalaryCheckQueue = new ScheduledQueue(Jobs.SALARY_UPDATE);
export const SalaryCheckQueue = _SalaryCheckQueue.queue;

// TODO: change this to be time zone accurate
// needs to fire at 10am and 10pm Eastern
// currently it's in UTC
// Disable when not on production to save our poor home PCs
if (process.env.PRODUCTION) {
    SalaryCheckQueue.add("salarycheck", {}, { repeat: { cron: "0 1 * * *" } });
}
