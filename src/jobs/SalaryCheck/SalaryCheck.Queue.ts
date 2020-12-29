import { Queue, QueueScheduler } from "bullmq";
import { getRedis } from "../../factories/IORedisFactory";

const SalaryCheckQueueScheduler = new QueueScheduler("salarycheck", { connection: getRedis() });
export const SalaryCheckQueue = new Queue("salarycheck", { connection: getRedis() });

SalaryCheckQueue.on("waiting", (job) => {
    console.log("| " + Object.keys(job))
    console.log(`A job with ID ${job.id} is waiting`);
});

// What time zone should the cron job be formatted for?
// Currently assuming PST for local testing purposes.
// Assuming the dev environment to be UTC.
SalaryCheckQueue.add("salarycheck", {}, { repeat: { cron: "* * * * *" } });