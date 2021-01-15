import {Jobs} from "./Jobs";
import {lazyInject} from "../../services/inversify.config";
import {Redis} from "ioredis";
import {TYPES} from "../../services/types";
import {Job, Worker as BullWorker} from "bullmq";

export type WorkerFunction = (job: Job) => any;

export class Worker {
    @lazyInject(TYPES.Redis) redis: Redis;
    constructor(job: Jobs, handler: WorkerFunction) {
        this.jobType = job;
        this.worker = new BullWorker(job, handler, {connection: this.redis});

        this.worker.on("waiting", (job: Job) => {
            console.log("| " + Object.keys(job));
            console.log(`A job with ID ${job.id} is waiting in the ${this.jobType} queue`);
        });
    }
    jobType: Jobs;
    worker: BullWorker;
}