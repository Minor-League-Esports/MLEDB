import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {Redis} from "ioredis";
import {QueueScheduler, Queue as BullQueue, JobsOptions, Job} from "bullmq";
import {Jobs} from "./Jobs";

export class Queue {
    @lazyInject(TYPES.Redis) redis: Redis;

    constructor (job: Jobs, defaultJobOptions: JobsOptions = {removeOnComplete: true}) {
        this.queue = new BullQueue(job, {connection: this.redis, defaultJobOptions: defaultJobOptions});
        this.jobType = job;
    }
    jobType: Jobs;
    queue: BullQueue;
}

export class ScheduledQueue extends Queue {
    constructor(job: Jobs) {
        super(job);
        this.queueScheduler = new QueueScheduler(job, {connection: this.redis});

        this.queue.on("waiting", (job: Job) => {
            console.log("|||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||");
            console.log("||||\t" + Object.keys(job));
            console.log(`||||\t   ID: ${job.id}`);
            console.log(`||||\tQUEUE: ${this.jobType}`);
            console.log("||||\tSTATE: WAITING");
            console.log("|||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||");
        });

        this.queue.on("stalled", (job: Job) => {
            console.log("|||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||");
            console.log("||||\t" + Object.keys(job));
            console.log(`||||\t   ID: ${job.id}`);
            console.log(`||||\tQUEUE: ${this.jobType}`);
            console.log("||||\tSTATE: STALLED");
            console.log("|||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||");
        });
    }

    queueScheduler: QueueScheduler;
}