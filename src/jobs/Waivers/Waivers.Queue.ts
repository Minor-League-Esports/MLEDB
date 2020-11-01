import {Queue, QueueScheduler} from "bullmq";

const WaiverQueueScheduler = new QueueScheduler("waiver");
export const WaiverQueue = new Queue("waiver");

WaiverQueue.on("waiting", (job)=>{
    console.log("| " + Object.keys(job))
    console.log(`A job with ID ${job.id} is waiting`);
})

WaiverQueue.add("waiver", {}, {repeat: {cron: "* * * * *"}})