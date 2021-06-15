import { lazyInject } from "../../services/inversify.config";
import { TYPES } from "../../services/types";
import { Redis } from "ioredis";
import { QueueScheduler, Queue as BullQueue, JobsOptions, Job } from "bullmq";
import { Jobs } from "./Jobs";
import { ILogService } from "../../services/Log/LogService";

export class Queue {
    @lazyInject(TYPES.Redis) redis: Redis;
    @lazyInject(TYPES.LogService) ls: ILogService;

    constructor(job: Jobs, defaultJobOptions: JobsOptions = { removeOnComplete: true }) {
        this.queue = new BullQueue(job, {
            connection: this.redis,
            defaultJobOptions: defaultJobOptions,
        });
        this.jobType = job;

        this.queue.on("waiting", (job: Job) => {
            this.ls.log(
                JSON.stringify({
                    keys: Object.keys(job),
                    id: job.id,
                    queue: this.jobType,
                    state: "Complete",
                })
            );
        });

        this.queue.on("stalled", (job: Job) => {
            this.ls.log(
                JSON.stringify({
                    keys: Object.keys(job),
                    id: job.id,
                    queue: this.jobType,
                    state: "Failed",
                })
            );
        });
    }
    jobType: Jobs;
    queue: BullQueue;
}

export class ScheduledQueue extends Queue {
    constructor(job: Jobs) {
        super(job);
        this.queueScheduler = new QueueScheduler(job, {
            connection: this.redis,
        });
    }

    queueScheduler: QueueScheduler;
}
