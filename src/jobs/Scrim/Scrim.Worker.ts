import {BackoffOptions, Job} from "bullmq";
import {BaseWorker, Jobs} from "../helpers";
import {ScrimState} from "../../models/internal/Scrim/ScrimState";
import {lazyInject} from "../../services/inversify.config";
import {IScrimStateService} from "../../services/Scrim/ScrimStateService";
import {TYPES} from "../../services/types";
import {IDiscordLogService} from "../../services/DiscordLog/DiscordLogService";
import {MikroORM, RequestContext} from "@mikro-orm/core";
import {IScrimInternalService} from "../../services/Scrim/ScrimInternalService";
import {Client} from "discord.js";

function buildScrimStateMap(sss: IScrimStateService): Map<ScrimState, CallableFunction> {
    return new Map<ScrimState, CallableFunction> (
        [
            [ScrimState.CHECK_SETTINGS          , sss.checkSettings.bind(sss)],
            [ScrimState.COLLECT_SETTINGS        , sss.collectSettings.bind(sss)],
            [ScrimState.CHECK_PLAYERS           , sss.checkPlayers.bind(sss)],
            [ScrimState.COLLECT_PLAYERS         , sss.collectPlayers.bind(sss)],
            [ScrimState.COLLECT_PINGS           , sss.collectPings.bind(sss)],
            [ScrimState.CONFIRM_PINGS           , sss.confirmPings.bind(sss)],
            [ScrimState.FULL                    , sss.full.bind(sss)],
            [ScrimState.EMPTY                   , sss.empty.bind(sss)],
            [ScrimState.CHECK_REPLAYS           , sss.checkReplays.bind(sss)],
            [ScrimState.COLLECT_REPLAYS         , sss.collectReplays.bind(sss)],
            [ScrimState.PULL_REPLAYS            , sss.pullReplays.bind(sss)],
            [ScrimState.CONFIRM_REPLAYS         , sss.confirmReplays.bind(sss)],
            [ScrimState.DONE                    , sss.done.bind(sss)],
            [ScrimState.AWAITING_REPLAYS        , sss.awaitingReplays.bind(sss)]
        ]
    );
}

class ScrimWorker extends BaseWorker {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    ScrimStateMap: Map<ScrimState, CallableFunction>;

    constructor() {
        super();
        this.ScrimStateMap = buildScrimStateMap(this.sss);
    }

    readonly handler = async (job: Job): Promise<void> => {
        return new Promise<void>((resolve, reject) => {
            RequestContext.create(this.orm.em, async () => {
                const jobHandler = this.ScrimStateMap.get(job.name as ScrimState);
                if (jobHandler) {
                    try {
                        resolve(await jobHandler(job.data));
                    } catch (e) {
                        reject(e);
                    }
                } else {
                    await this.dls.warn(`Scrim State: \`${job.name}\``, "Unknown Scrim State Encountered!");
                }
            });
        });
    }

    jobType(): Jobs {
        return Jobs.SCRIMS;
    }

    onFailed = async (job: Job) => {
        console.trace("!!! JOB FAILED !!!", job);
        await this.dls.warn(
            `\n\`\`\`${job.stacktrace.join("\n")}\n\`\`\``,
            `Scrim failed at state ${job.data.state}\n${job.failedReason}`
        );

        // If the job is meant to retry more, do nothing
        if (job.opts.attempts &&
            job.opts.attempts !== job.attemptsMade) {
            const user = await this.discordClient.users.fetch(job.data.submitterDiscordId || "");
            let retryTimeString;
            // try...catch because I'm not certain if backoff will always be defined when I expect it to be.
            try {
                retryTimeString = `in ${(((job.opts.backoff as BackoffOptions).delay as number) * job.attemptsMade) / 1000} seconds`;

            } catch (e) { 
                this.dls.warn("Error attempting to parse Job retry time.");
            }

            await this.dls.warn(
                `${user ?? "User not found"} Retrying ${retryTimeString ?? ""}...`,
                `${job.data.state ?? "state not found"} Retry attempts made: ${job.attemptsMade}`
            );
            return;
        }

        let cancelReason: string;
        switch (job.data.lastState) { 
            case ScrimState.PULL_REPLAYS:
                cancelReason = "An error occurred while downloading replay data.";
                break;
            
            default:
                cancelReason = "An error occurred while changing Scrim states.";
                break;
        }

        await this.sis.setCancel(job.data, {title: cancelReason, desc: job.failedReason});
        await this.sss.set(job.data, ScrimState.DONE);
    }

    onWaiting = async (job: Job) => { 
        this.dls.log("Scrim waiting...", `${job.data.state}`);
    }
}

const _ScrimWorker = new ScrimWorker();
export {_ScrimWorker as ScrimWorker};

_ScrimWorker.worker.on("failed", _ScrimWorker.onFailed);

_ScrimWorker.worker.on("waiting", _ScrimWorker.onWaiting);