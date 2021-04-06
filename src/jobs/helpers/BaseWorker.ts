import {Jobs} from "./Jobs";
import {lazyInject} from "../../services/inversify.config";
import {Redis} from "ioredis";
import {TYPES} from "../../services/types";
import {Job, Worker} from "bullmq";
import {WorkerFunction} from "./index";
import {MikroORM, RequestContext} from "@mikro-orm/core";
import {IDiscordLogService} from "../../services/DiscordLog/DiscordLogService";
import {IContextService} from "../../services/Context/ContextService";

export abstract class BaseWorker {
    @lazyInject(TYPES.Redis) redis: Redis;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.ContextService) contextService: IContextService;
    abstract readonly handler: WorkerFunction;
    abstract jobType(): Jobs;

    worker: Worker;
    logTitle: (job: Job) => Promise<string> = async (job: Job) => `\`    ID:\` ${job.id}\n\`  NAME:\` ${job.name}`;
    logBody: (job: Job) => Promise<string> = async (job: Job) => `${job.timestamp}: Attempting to resolve job handler`;

    constructor() {
        const wrappedHandler: (job: Job) => Promise<any> = async (job: Job) => {
            try {
                await new Promise((resolve, reject) => RequestContext.create(this.orm.em, async () => {

                    const namespaced = async () => {
                        try {
                            await this.dls.debug(await this.logBody(job), (await this.logTitle(job)) + "\n\nAttempting to resolve job handler...");
                            resolve(await this.handler(job));
                        } catch (e) {
                            reject(e);
                        }
                    };
                    await this.contextService.runInContext(namespaced);
                }));
            } catch (e) {
                await this.dls.error(e?.stack, (await this.logTitle(job)) + `\n\`FAILED:\` ${e?.message}`);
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
