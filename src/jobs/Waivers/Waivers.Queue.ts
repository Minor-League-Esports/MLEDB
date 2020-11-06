import {Queue, QueueScheduler} from "bullmq";
import {getRedis} from "../../IORedisFactory";

const WaiverQueueScheduler = new QueueScheduler("waiver", {connection: getRedis()});
export const WaiverQueue = new Queue("waiver", {connection: getRedis()});

WaiverQueue.on("waiting", (job)=>{
    console.log("| " + Object.keys(job))
    console.log(`A job with ID ${job.id} is waiting`);
})

WaiverQueue.add("waiver", {}, {repeat: {cron: "* * * * *"}})