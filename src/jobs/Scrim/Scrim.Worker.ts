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
            [ScrimState.AWAITING_REPLAYS        , sss.awaitingReplays.bind(sss)],
            [ScrimState.COLLECT_REPLAYS         , sss.collectReplays.bind(sss)],
            [ScrimState.PULL_REPLAYS            , sss.pullReplays.bind(sss)],
            [ScrimState.VERIFY_REPLAYS          , sss.verifyReplays.bind(sss)],
            [ScrimState.CONFIRM_REPLAYS         , sss.confirmReplays.bind(sss)],
            [ScrimState.SAVE_SCRIM              , sss.saveScrim.bind(sss)],
            [ScrimState.CANCEL                  , sss.cancel.bind(sss)],
            [ScrimState.DONE                    , sss.done.bind(sss)]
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
        const scrim = job.data as ScrimInternal;
        if(!(await this.orm.isConnected())) {
            await this.dls.debug("Don't worry, it's still in play.","Reconnecting Wang");
            await this.orm.connect();
        }
        return new Promise<void>((resolve, reject) => {
            RequestContext.create(this.orm.em, async () => {
                const jobHandler = this.ScrimStateMap.get(scrim.state);
                if (jobHandler) {
                    try {
                        resolve(await jobHandler(scrim));
                    } catch (e) {
                        if(!e.hasOwnProperty("message")) e.message = "Scrim Job error. Missing Message.";
                        await this.dls.reportException(e ?? new Error("Scrim Job error not received."), `Scrim State: \`${job.name}\``);
                        reject(e ?? new Error("Scrim Job error not received."));
                    }
                } else {
                    const e = new Error("Unknown Scrim State encountered.");
                    await this.dls.reportException(e, `Scrim State: \`${job.name}\``);
                    reject(e);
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

            await this.dls.warn(
                `${submitter ?? "User not found"} Retrying ${retryTimeString ?? ""}...`,
                `${scrim.state ?? "state not found"} Retry attempts made: ${job.attemptsMade}`
            );
            return;
        }

        await this.sis.setCancelReason(scrim, scrim.cancelReason ?? "An error occurred while updating scrim states.");
        await this.sss.set(scrim, ScrimState.CANCEL);
    }
}

const _ScrimWorker = new ScrimWorker();
export {_ScrimWorker as ScrimWorker};

_ScrimWorker.worker.on("failed", _ScrimWorker.onFailed);