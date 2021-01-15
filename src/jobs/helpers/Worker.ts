import {Jobs} from "./Jobs";
import {lazyInject} from "../../services/inversify.config";
import {Redis} from "ioredis";
import {TYPES} from "../../services/types";
import {Job, Worker as BullWorker} from "bullmq";
import {WorkerFunction} from "./index";
import {MikroORM} from "@mikro-orm/core";

export abstract class Worker {
    @lazyInject(TYPES.Redis) redis: Redis;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    abstract readonly handler: WorkerFunction;
    abstract jobType(): Jobs;

    worker: BullWorker;

    protected constructor() {
        const wrappedHandler: (job: Job) => Promise<any> = (job: Job) => this.handler(job);

        this.worker = new BullWorker(this.jobType(), wrappedHandler, {connection: this.redis});

        this.worker.on("waiting", (job: Job) => {
            console.log("| " + Object.keys(job));
            console.log(`A job with ID ${job.id} is waiting in the ${this.jobType()} queue`);
        });
    }
}