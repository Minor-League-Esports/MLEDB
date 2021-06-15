import { Jobs } from "./Jobs";
import { lazyInject } from "../../services/inversify.config";
import { Redis } from "ioredis";
import { TYPES } from "../../services/types";
import { Job, Worker } from "bullmq";
import { WorkerFunction } from "./index";
import { MikroORM, RequestContext } from "@mikro-orm/core";
import { ILogService } from "../../services/Log/LogService";
import { IContextService } from "../../services/Context/ContextService";

export abstract class BaseWorker {
    @lazyInject(TYPES.Redis) redis: Redis;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.ContextService) contextService: IContextService;
    abstract readonly handler: WorkerFunction;
    abstract jobType(): Jobs;

    worker: Worker;
    logTitle: (job: Job) => Promise<string> = async (job: Job) => `\`    ID:\` ${job.id}\n\`  NAME:\` ${job.name}`;
    logBody: (job: Job) => Promise<string> = async (job: Job) => `${job.timestamp}: Attempting to resolve job handler`;

    constructor() {
        const wrappedHandler: (job: Job) => Promise<any> = async (job: Job) => {
            try {
                await new Promise((resolve, reject) =>
                    RequestContext.create(this.orm.em, async () => {
                        const namespaced = async () => {
                            try {
                                await this.ls.debug(
                                    await this.logBody(job),
                                    (await this.logTitle(job)) + "\n\nAttempting to resolve job handler..."
                                );
                                resolve(await this.handler(job));
                            } catch (e) {
                                reject(e);
                            }
                        };
                        await this.contextService.runInContext(namespaced);
                    })
                );
            } catch (e) {
                await this.ls.error(e?.stack, (await this.logTitle(job)) + `\n\`FAILED:\` ${e?.message}`);
                throw e;
            }
        };

        this.worker = new Worker(this.jobType(), wrappedHandler, {
            connection: this.redis,
        });

        this.worker.on("completed", (job: Job) => {
            this.ls.log(
                JSON.stringify({
                    keys: Object.keys(job),
                    id: job.id,
                    queue: this.jobType(),
                    state: "Complete",
                })
            );
        });

        this.worker.on("failed", (job: Job) => {
            this.ls.log(
                JSON.stringify({
                    keys: Object.keys(job),
                    id: job.id,
                    queue: this.jobType(),
                    state: "Failed",
                })
            );
        });
    }
}
