import { Queue, QueueScheduler } from "bullmq";
import { getRedis } from "../../factories/IORedisFactory";

const PsyonixQueueScheduler = new QueueScheduler("psyonix", { connection: getRedis() });
export const PsyonixQueue = new Queue("psyonix", { connection: getRedis() });

PsyonixQueue.on("waiting", (job) => {
    console.log("| " + Object.keys(job))
    console.log(`A job with ID ${job.id} is waiting`);
});

// What time zone should the cron job be formatted for?
// Currently assuming PST for local testing purposes.
// Assuming the dev environment to be UTC.
PsyonixQueue.add("psyonix", {}, { repeat: { cron: "* * * * *" } });