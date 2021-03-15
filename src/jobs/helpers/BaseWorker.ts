import {Jobs} from "./Jobs";
import {lazyInject} from "../../services/inversify.config";
import {Redis} from "ioredis";
import {TYPES} from "../../services/types";
import {Job, Worker} from "bullmq";
import {WorkerFunction} from "./index";
import {MikroORM, RequestContext} from "@mikro-orm/core";
import {IDiscordLogService} from "../../services/DiscordLog/DiscordLogService";

export abstract class BaseWorker {
    @lazyInject(TYPES.Redis) redis: Redis;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    abstract readonly handler: WorkerFunction;
    abstract jobType(): Jobs;

    worker: Worker;

    constructor() {
        const wrappedHandler: (job: Job) => Promise<any> = async (job: Job) => {
            try {
                await new Promise((resolve, reject) => RequestContext.create(this.orm.em, async () => {
                    try {
                        console.log(`Job ${this.jobType()}|${job.name}|${job.id} Executing...`);
                        const value = await this.handler(job);
                        resolve(value);
                    } catch (e) {
                        reject(e);
                    }
                }));
            } catch (e) {
                console.log(e);
                await this.dls.reportException(e, "Error in job!");
            }
        };

        this.worker = new Worker(this.jobType(), wrappedHandler, {connection: this.redis});

        this.worker.on("waiting", (job: Job) => {
            console.log(`||||\tA job with ID ${job.id} is WAITING in the ${this.jobType()} queue||||`);
        });

        this.worker.on("completed", (job: Job) => {
            console.log(`||||\tA job with ID ${job.id} is COMPLETE in the ${this.jobType()} queue||||`);
        });

        this.worker.on("stalled", (job: Job) => {
            console.log(`||||\tA job with ID ${job.id} is STALLED in the ${this.jobType()} queue||||`);
            this.dls.error(`||||\tA job with ID ${job.id} is STALLED in the ${this.jobType()} queue||||`, job.failedReason);
        });
    }
}