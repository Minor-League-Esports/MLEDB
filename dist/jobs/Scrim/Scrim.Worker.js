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
exports.ScrimWorker = void 0;
const helpers_1 = require("../helpers");
const ScrimState_1 = require("../../models/internal/Scrim/ScrimState");
const inversify_config_1 = require("../../services/inversify.config");
const types_1 = require("../../services/types");
const core_1 = require("@mikro-orm/core");
const discord_1 = require("@typeit/discord");
class ScrimWorker extends helpers_1.BaseWorker {
    constructor() {
        super();
        this.handler = async (job) => {
            const scrim = JSON.parse(job.data);
            if (!(await this.orm.isConnected())) {
                await this.ls.debug("Don't worry, it's still in play.", "Pre-SCRIMJOB Wang Reconnection\n(orm was disconnected prior to scrimjob handler execution)");
                await this.orm.connect();
            }
            scrim.jobId = job.id;
            await this.sis.setState(scrim, job.name);
            await this.sis.setLogTitle(scrim, await this.logTitle(job));
            await this.sms.saveScrimToRedis(scrim);
            const jobHandler = await this.sss.getJobHandler(scrim);
            if (!jobHandler) {
                throw new Error(`${job.name} Scrim state not found`);
            }
            await this.cs.set("scrim-state", scrim.state);
            return await jobHandler.bind(this.sss)(scrim);
        };
        this.logTitle = (job) => {
            return Promise.resolve(`\`    ID:\` ${job.id}\n\`  NAME:\` ${job.name}\n\`WORKER:\` ${this.worker.name}`);
        };
        this.logBody = (job) => {
            return this.sis.getLogString(JSON.parse(job.data));
        };
        this.onFailed = async (job) => {
            var _a, _b, _c;
            const scrim = JSON.parse(job.data);
            // If there is a backoff and we have remaining attempts, log that we're retrying a job
            if (job.opts.backoff &&
                job.attemptsMade < ((_a = job.opts.attempts) !== null && _a !== void 0 ? _a : 0)) {
                let retryTimeString;
                if ((_b = job.opts.backoff) === null || _b === void 0 ? void 0 : _b.delay) {
                    retryTimeString = `in ${(job.opts.backoff.delay * job.attemptsMade) / 1000} seconds`;
                }
                await this.ls.warn([retryTimeString, ...job.stacktrace].join("\n"), (await this.logTitle(job)) + `\nRetry #${job.attemptsMade} ${retryTimeString !== null && retryTimeString !== void 0 ? retryTimeString : ""}...`);
                // If we're pulling replays, 
                // and we've already failed a couple times,
                // let the submitter know we're experiencing issues.
                if (scrim.state === ScrimState_1.ScrimState.PULL_REPLAYS &&
                    job.attemptsMade === 2) {
                    try {
                        const submitter = await this.sis.getSubmitter(scrim);
                        if (submitter) {
                            const embed = await this.des.getGenericEmbed("Attempting to re-parse replays...", "I encountered an error while attempting to parse replays. Usually, this means Ballchasing is experiences high usage rates and is taking time to respond.\nI will automatically retry this stage a handful of times before quitting, and I will DM you when I quit.\nThis should take 15-20 minutes at most.", scrim.league);
                            await this.dhs.safeDm(await this.discordClient.users.fetch(submitter.discordId), embed);
                        }
                    }
                    catch (e) {
                        if (!(e instanceof Error))
                            throw e;
                        await this.ls.reportException(e, "Error while trying to DM submitter about replay failure.");
                    }
                }
            }
            // If there is no backoff or we're out of retries, log and cancel the scrim
            else {
                await this.sis.setCancelReason(scrim, (_c = scrim.cancelReason) !== null && _c !== void 0 ? _c : "An error occurred while updating scrim states.");
                this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
            }
        };
        this.worker.on("failed", this.onFailed);
    }
    jobType() {
        return helpers_1.Jobs.SCRIMS;
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], ScrimWorker.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], ScrimWorker.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimManagerService),
    __metadata("design:type", Object)
], ScrimWorker.prototype, "sms", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], ScrimWorker.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], ScrimWorker.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ScrimWorker.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], ScrimWorker.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], ScrimWorker.prototype, "orm", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ContextService),
    __metadata("design:type", Object)
], ScrimWorker.prototype, "cs", void 0);
const _ScrimWorker = new ScrimWorker();
exports.ScrimWorker = _ScrimWorker;
