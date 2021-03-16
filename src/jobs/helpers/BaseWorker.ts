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
                await this.dls.reportException(e, "Error in job!");
                throw e;
            }
        };

        this.worker = new Worker(this.jobType(), wrappedHandler, {connection: this.redis});

        this.worker.on("completed", (job: Job) => {
            console.log("|||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||");
            console.log("||||\t" + Object.keys(job));
            console.log(`||||\t   ID: ${job.id}`);
            console.log(`||||\tQUEUE: ${this.jobType()}`);
            console.log("||||\tSTATE: COMPLETED");
            console.log("|||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||");
        });

        this.worker.on("failed", (job: Job) => {
            console.log("|||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||");
            console.log("||||\t" + Object.keys(job));
            console.log(`||||\t   ID: ${job.id}`);
            console.log(`||||\tQUEUE: ${this.jobType()}`);
            console.log("||||\tSTATE: FAILED");
            console.log("|||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||||");
        });

    }
}
