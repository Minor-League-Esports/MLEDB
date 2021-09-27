"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseWorker = void 0;
const inversify_config_1 = require("../../services/inversify.config");
const types_1 = require("../../services/types");
const bullmq_1 = require("bullmq");
const core_1 = require("@mikro-orm/core");
class BaseWorker {
    constructor() {
        this.logTitle = async (job) => `\`    ID:\` ${job.id}\n\`  NAME:\` ${job.name}`;
        this.logBody = async (job) => `${job.timestamp}: Attempting to resolve job handler`;
        const wrappedHandler = async (job) => {
            try {
                await new Promise((resolve, reject) => core_1.RequestContext.create(this.orm.em, async () => {
                    const namespaced = async () => {
                        try {
                            await this.ls.debug(await this.logBody(job), (await this.logTitle(job)) + "\n\nAttempting to resolve job handler...");
                            resolve(await this.handler(job));
                        }
                        catch (e) {
                            reject(e);
                        }
                    };
                    await this.contextService.runInContext(namespaced);
                }));
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.error(e.stack, (await this.logTitle(job)) + `\n\`FAILED:\` ${e.message}`);
                throw e;
            }
        };
        this.worker = new bullmq_1.Worker(this.jobType(), wrappedHandler, { connection: this.redis });
        this.worker.on("completed", (job) => {
            this.ls.log(JSON.stringify({
                keys: Object.keys(job),
                id: job.id,
                queue: this.jobType(),
                state: "Complete"
            }));
        });
        this.worker.on("failed", (job) => {
            this.ls.log(JSON.stringify({
                keys: Object.keys(job),
                id: job.id,
                queue: this.jobType(),
                state: "Failed"
            }));
        });
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.Redis),
    __metadata("design:type", Object)
], BaseWorker.prototype, "redis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], BaseWorker.prototype, "orm", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], BaseWorker.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ContextService),
    __metadata("design:type", Object)
], BaseWorker.prototype, "contextService", void 0);
exports.BaseWorker = BaseWorker;
