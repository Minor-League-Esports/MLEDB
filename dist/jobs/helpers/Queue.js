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
exports.ScheduledQueue = exports.Queue = void 0;
const inversify_config_1 = require("../../services/inversify.config");
const types_1 = require("../../services/types");
const bullmq_1 = require("bullmq");
class Queue {
    constructor(job, defaultJobOptions = { removeOnComplete: true }) {
        this.queue = new bullmq_1.Queue(job, { connection: this.redis, defaultJobOptions: defaultJobOptions });
        this.jobType = job;
        this.queue.on("waiting", (job) => {
            this.ls.log(JSON.stringify({
                keys: Object.keys(job),
                id: job.id,
                queue: this.jobType,
                state: "Complete"
            }));
        });
        this.queue.on("stalled", (job) => {
            this.ls.log(JSON.stringify({
                keys: Object.keys(job),
                id: job.id,
                queue: this.jobType,
                state: "Failed"
            }));
        });
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.Redis),
    __metadata("design:type", Object)
], Queue.prototype, "redis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], Queue.prototype, "ls", void 0);
exports.Queue = Queue;
class ScheduledQueue extends Queue {
    constructor(job) {
        super(job);
        this.queueScheduler = new bullmq_1.QueueScheduler(job, { connection: this.redis });
    }
}
exports.ScheduledQueue = ScheduledQueue;
