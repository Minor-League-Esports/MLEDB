import {BackoffOptions, Job} from "bullmq";
import {BaseWorker, Jobs} from "../helpers";
import {ScrimState} from "../../models/internal/Scrim/ScrimState";
import {lazyInject} from "../../services/inversify.config";
import {IScrimStateService} from "../../services/Scrim/ScrimStateService";
import {TYPES} from "../../services/types";
import {IDiscordLogService} from "../../services/DiscordLog/DiscordLogService";
import {MikroORM, RequestContext} from "@mikro-orm/core";
import {IScrimInternalService} from "../../services/Scrim/ScrimInternalService";
import {Client} from "@typeit/discord";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {IDiscordEmbedService} from "../../services/DiscordEmbedService/DiscordEmbedService";

class ScrimWorker extends BaseWorker {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.ORM) orm: MikroORM;

    constructor() {
        super();
    }

    readonly handler = async (job: Job): Promise<void> => {
        const scrim = job.data as ScrimInternal;
        if(!(await this.orm.isConnected())) {
            await this.dls.debug("Don't worry, it's still in play.","Reconnecting Wang");
            await this.orm.connect();
        }
        return new Promise<void>((resolve, reject) => {
            RequestContext.create(this.orm.em, async () => {
                try {
                    await this.dls.debug(`Executing ScrimJob ${job.id} in state ${scrim.state}`, "Scrim Worker");
                    // await this.dls.debug(JSON.stringify(job.data.replayDownloadResponses, null, 2));
                    const jobHandler = await this.sss.getJobHandler(scrim);
                    resolve(await jobHandler.bind(this.sss)(scrim));
                } catch (e) {
                    if (!e.hasOwnProperty("message")) e.message = "Scrim Job error. Missing Message.";
                    await this.dls.reportException(e ?? new Error("Scrim Job error not received."), `Scrim State: \`${job.name}\``);
                    reject(e ?? new Error("Scrim Job error not received."));
                }
            });
        });
    }

    jobType(): Jobs {
        return Jobs.SCRIMS;
    }

    onFailed = async (job: Job) => {
        console.trace("!!! SCRIMJOB FAILED !!!", job);

        const scrim = job.data as ScrimInternal;
        const host = await this.discordClient.users.fetch(scrim.hostDiscordId);
        await this.dls.warn(
            `${host.tag}\n${job.stacktrace.join("\n").substring(0, 2000)}`,
            `${scrim.state} ScrimJob Error\n${job.failedReason}`
        );

        // If the job is meant to retry more, do nothing
        if (job.opts.attempts &&
            job.opts.attempts !== job.attemptsMade) {
            const submitter = await this.discordClient.users.fetch(scrim.submitterDiscordId || "");
            let retryTimeString;
            if ((job.opts.backoff as BackoffOptions)?.delay) { 
                retryTimeString = `in ${(((job.opts.backoff as BackoffOptions).delay as number) * job.attemptsMade) / 1000} seconds`;
            }

            // If we've already failed replays a couple of times, let the submitter know we're experiencing issues.
            if (scrim.state === ScrimState.PULL_REPLAYS &&
                job.attemptsMade === 2) { 
                try {
                    const embed = await this.des.getGenericEmbed(
                        "Attempting to re-parse replays...",
                        "I encountered an error while attempting to parse replays. Usually, this means Ballchasing is experiences high usage rates and is taking time to respond.\nI will automatically retry this stage a handful of times before quitting, and I will DM you when I quit.\nThis should take 15-20 minutes at most.",
                        scrim.league
                    );
                    await submitter.send(embed);
                }
                catch (e) { 
                    await this.dls.reportException(e, "Error while trying to DM submitter about replay failure.");
                }
            }

            await this.dls.warn(
                `${submitter ?? "User not found"} Retrying ${retryTimeString ?? ""}...`,
                `${scrim.state ?? "state not found"} Retry attempts made: ${job.attemptsMade}`
            );
            return;
        }

        await this.sis.setCancelReason(scrim, scrim.cancelReason ?? "An error occurred while updating scrim states.");
        await this.sss.queueJob(scrim, ScrimState.CANCEL);
    }
}

const _ScrimWorker = new ScrimWorker();
export {_ScrimWorker as ScrimWorker};

_ScrimWorker.worker.on("failed", _ScrimWorker.onFailed);