import { BackoffOptions, Job } from "bullmq";
import { BaseWorker, Jobs } from "../helpers";
import { ScrimState } from "../../models/internal/Scrim/ScrimState";
import { lazyInject } from "../../services/inversify.config";
import { IScrimStateService } from "../../services/Scrim/ScrimStateService";
import { TYPES } from "../../services/types";
import { ILogService } from "../../services/Log/LogService";
import { MikroORM } from "@mikro-orm/core";
import { IScrimInternalService } from "../../services/Scrim/ScrimInternalService";
import { ScrimInternal } from "../../models/internal/Scrim/Scrim";
import { IDiscordEmbedService } from "../../services/DiscordEmbedService/DiscordEmbedService";
import { IDiscordHelperService } from "../../services/DiscordHelper/DiscordHelperService";
import { Client } from "@typeit/discord";
import { IScrimManagerService } from "../../services/Scrim/ScrimManagerService";
import { IContextService } from "../../services/Context/ContextService";

class ScrimWorker extends BaseWorker {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.ContextService) cs: IContextService;

    constructor() {
        super();

        this.worker.on("failed", this.onFailed);
    }

    readonly handler = async (job: Job): Promise<void> => {
        const scrim = JSON.parse(job.data) as ScrimInternal;
        if (!(await this.orm.isConnected())) {
            await this.ls.debug(
                "Don't worry, it's still in play.",
                "Pre-SCRIMJOB Wang Reconnection\n(orm was disconnected prior to scrimjob handler execution)"
            );
            await this.orm.connect();
        }

        scrim.jobId = job.id;
        await this.sis.setState(scrim, job.name as ScrimState);
        await this.sis.setLogTitle(scrim, await this.logTitle(job));

        await this.sms.saveScrimToRedis(scrim);

        const jobHandler = await this.sss.getJobHandler(scrim);
        if (!jobHandler) {
            throw new Error(`${job.name} Scrim state not found`);
        }
        await this.cs.set("scrim-state", scrim.state);
        return await jobHandler.bind(this.sss)(scrim);
    };

    jobType(): Jobs {
        return Jobs.SCRIMS;
    }

    logTitle = (job: Job) => {
        return Promise.resolve(`\`    ID:\` ${job.id}\n\`  NAME:\` ${job.name}\n\`WORKER:\` ${this.worker.name}`);
    };

    logBody = (job: Job) => {
        return this.sis.getLogString(JSON.parse(job.data) as ScrimInternal);
    };

    onFailed = async (job: Job) => {
        const scrim = JSON.parse(job.data) as ScrimInternal;

        // If there is a backoff and we have remaining attempts, log that we're retrying a job
        if (job.opts.backoff && job.attemptsMade < (job.opts.attempts ?? 0)) {
            let retryTimeString;
            if ((job.opts.backoff as BackoffOptions)?.delay) {
                retryTimeString = `in ${
                    (((job.opts.backoff as BackoffOptions).delay as number) * job.attemptsMade) / 1000
                } seconds`;
            }
            await this.ls.warn(
                [retryTimeString, ...job.stacktrace].join("\n"),
                (await this.logTitle(job)) + `\nRetry #${job.attemptsMade} ${retryTimeString ?? ""}...`
            );

            // If we're pulling replays,
            // and we've already failed a couple times,
            // let the submitter know we're experiencing issues.
            if (scrim.state === ScrimState.PULL_REPLAYS && job.attemptsMade === 2) {
                try {
                    const submitter = await this.sis.getSubmitter(scrim);
                    if (submitter) {
                        const embed = await this.des.getGenericEmbed(
                            "Attempting to re-parse replays...",
                            "I encountered an error while attempting to parse replays. Usually, this means Ballchasing is experiences high usage rates and is taking time to respond.\nI will automatically retry this stage a handful of times before quitting, and I will DM you when I quit.\nThis should take 15-20 minutes at most.",
                            scrim.league
                        );
                        await this.dhs.safeDm(await this.discordClient.users.fetch(submitter.discordId), embed);
                    }
                } catch (e) {
                    await this.ls.reportException(e, "Error while trying to DM submitter about replay failure.");
                }
            }
        }
        // If there is no backoff or we're out of retries, log and cancel the scrim
        else {
            await this.sis.setCancelReason(
                scrim,
                scrim.cancelReason ?? "An error occurred while updating scrim states."
            );
            this.sss.queueJob(scrim, ScrimState.CANCEL);
        }
    };
}

const _ScrimWorker = new ScrimWorker();
export { _ScrimWorker as ScrimWorker };
