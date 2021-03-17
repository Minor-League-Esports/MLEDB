import { Queue, QueueScheduler } from "bullmq";
import { getRedis } from "../../factories/IORedisFactory";

new QueueScheduler("salarycheck", { connection: getRedis() });
export const SalaryCheckQueue = new Queue("salarycheck", { connection: getRedis() });

SalaryCheckQueue.on("waiting", (job) => {
    console.log("| " + Object.keys(job));
    console.log(`A job with ID ${job.id} is waiting`);
});

// TODO: change this to be time zone accurate
// needs to fire at 10am and 10pm Eastern
// currently it's in PDT
// Disable when not on production to save our poor home PCs
if(process.env.PRODUCTION) {
    SalaryCheckQueue.add("salarycheck", {}, { repeat: { cron: "0 1 * * *" } });
}
