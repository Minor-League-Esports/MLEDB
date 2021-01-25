import {ScheduledQueue} from "../helpers/Queue";
import {Jobs} from "../helpers/Jobs";

export const WaiverQueue = new ScheduledQueue(Jobs.WAIVERS);

WaiverQueue.queue.on("waiting", (job) => {
    console.log("| " + Object.keys(job));
    console.log(`A job with ID ${job.id} is waiting`);
});

// WaiverQueue.queue.add("waiver", {}, {repeat: {cron: "* * * * *"}})
