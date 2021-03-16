import {BackoffOptions, Job} from "bullmq";
import {BaseWorker, Jobs} from "../helpers";
import {ScrimState} from "../../models/internal/Scrim/ScrimState";
import {lazyInject} from "../../services/inversify.config";
import {IScrimStateService} from "../../services/Scrim/ScrimStateService";
import {TYPES} from "../../services/types";
import {IDiscordLogService} from "../../services/DiscordLog/DiscordLogService";
import {MikroORM} from "@mikro-orm/core";
import {IScrimInternalService} from "../../services/Scrim/ScrimInternalService";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {IDiscordEmbedService} from "../../services/DiscordEmbedService/DiscordEmbedService";
import {IDiscordHelperService} from "../../services/DiscordHelper/DiscordHelperService";
import {Client} from "@typeit/discord";

class ScrimWorker extends BaseWorker {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    constructor() {
        super();

        this.worker.on("failed", this.onFailed);
    }

    readonly handler = async (job: Job): Promise<void> => {
        const scrim = JSON.parse(job.data) as ScrimInternal;
        if(!(await this.orm.isConnected())) {
            await this.dls.debug("Don't worry, it's still in play.", "Pre-SCRIMJOB Wang Reconnection\n(orm was disconnected prior to scrim state execution)");
            await this.orm.connect();
        }

        await this.dls.debug(`Executing ScrimJob ${job.id} in state ${scrim.state}`, "Scrim Worker");

        const jobHandler = await this.sss.getJobHandler(scrim);
        if (!jobHandler) {
            const e = new Error(`${job.name} Scrim state not found`);
            await this.dls.error(e.message, `${scrim.state} ID: ${job.id}\nUncaught SCRIMJOB Error!`);
            throw e;
        }

        return await jobHandler.bind(this.sss)(scrim);
    }

    jobType(): Jobs {
        return Jobs.SCRIMS;
    }

    onFailed = async (job: Job) => {
        const scrim = JSON.parse(job.data) as ScrimInternal;

        // If the job is meant to retry more, do nothing
        if (job.opts.backoff &&
            job.opts.attempts !== job.attemptsMade) {
            
            // If we've already failed replays a couple of times, let the submitter know we're experiencing issues.
            if (scrim.state === ScrimState.PULL_REPLAYS &&
                job.attemptsMade === 2) {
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
                }
                catch (e) {
                    await this.dls.reportException(e, "Error while trying to DM submitter about replay failure.");
                }
            }

            let retryTimeString;
            if ((job.opts.backoff as BackoffOptions)?.delay) {
                retryTimeString = `in ${(((job.opts.backoff as BackoffOptions).delay as number) * job.attemptsMade) / 1000} seconds`;
            }
            await this.dls.warn(
                `Retrying ${retryTimeString ?? ""}...`,
                `${scrim.state} Retry attempts made: ${job.attemptsMade}`
            );
            return;
        }
        // Otherwise, report the error and clean up
        else {
            console.trace("!!! SCRIMJOB FAILED !!!", job);
            await this.dls.error(
                `${job.stacktrace.join("\n")}`,
                `${scrim.state} Uncaught SCRIMJOB Error!\nFailed Reason: ${job.failedReason}`
            );

            await this.sis.setCancelReason(scrim, scrim.cancelReason ?? "An error occurred while updating scrim states.");
            this.sss.queueJob(scrim, ScrimState.CANCEL);
        }
    }
}

const _ScrimWorker = new ScrimWorker();
export {_ScrimWorker as ScrimWorker};
