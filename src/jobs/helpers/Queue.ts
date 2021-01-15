import {lazyInject} from "../../services/inversify.config";
import {TYPES} from "../../services/types";
import {Redis} from "ioredis";
import {QueueScheduler, Queue as BullQueue, Job, JobsOptions} from "bullmq";
import {Jobs} from "./Jobs";

export class Queue {
    @lazyInject(TYPES.Redis) redis: Redis;

    constructor (job: Jobs, defaultJobOptions: JobsOptions = {removeOnComplete: true}) {
        this.queue = new BullQueue(job, {connection: this.redis, defaultJobOptions: defaultJobOptions});
        this.jobType = job;
        this.queue.on("waiting", (job: Job) => {
            console.log("| " + Object.keys(job));
            console.log(`A job with ID ${job.id} is waiting in the ${this.jobType} queue`);
        });
    }
    jobType: Jobs;
    queue: BullQueue;
}

export class ScheduledQueue extends Queue {
    constructor(job: Jobs) {
        super(job);
        this.queueScheduler = new QueueScheduler(job, {connection: this.redis});
    }

    queueScheduler: QueueScheduler;
}