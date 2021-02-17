import {Job} from "bullmq";
import {BaseWorker, Jobs} from "../helpers";
import {ScrimState} from "../../models/internal/Scrim/ScrimState";
import {lazyInject} from "../../services/inversify.config";
import {IScrimStateService} from "../../services/Scrim/ScrimStateService";
import {TYPES} from "../../services/types";
import {IDiscordLogService} from "../../services/DiscordLog/DiscordLogService";
import {MikroORM, RequestContext} from "@mikro-orm/core";
import {IScrimInternalService} from "../../services/Scrim/ScrimInternalService";

function buildScrimStateMap(sss: IScrimStateService): Map<ScrimState, CallableFunction> {
    return new Map<ScrimState, CallableFunction> (
        [
            [ScrimState.CHECK_SETTINGS          , sss.checkSettings.bind(sss)],
            [ScrimState.COLLECT_SETTINGS        , sss.collectSettings.bind(sss)],
            [ScrimState.CONFIRM_SETTINGS        , sss.confirmSettings.bind(sss)],
            [ScrimState.CHECK_PLAYERS           , sss.checkPlayers.bind(sss)],
            [ScrimState.COLLECT_PLAYERS         , sss.collectPlayers.bind(sss)],
            [ScrimState.COLLECT_PINGS           , sss.collectPings.bind(sss)],
            [ScrimState.CONFIRM_PINGS           , sss.confirmPings.bind(sss)],
            [ScrimState.FULL                    , sss.full.bind(sss)],
            [ScrimState.EMPTY                   , sss.empty.bind(sss)],
            [ScrimState.CHECK_LOBBY_INFO        , sss.checkLobbyInfo.bind(sss)],
            [ScrimState.COLLECT_LOBBY_INFO      , sss.collectLobbyInfo.bind(sss)],
            [ScrimState.CHECK_REPLAYS           , sss.checkReplays.bind(sss)],
            [ScrimState.COLLECT_REPLAYS         , sss.collectReplays.bind(sss)],
            [ScrimState.PULL_REPLAY_DATA        , sss.pullReplayData.bind(sss)],
            [ScrimState.CONFIRM_REPLAYS         , sss.confirmReplays.bind(sss)],
            [ScrimState.DONE                    , sss.done.bind(sss)]
        ]
    );
}

class ScrimWorker extends BaseWorker {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    ScrimStateMap: Map<ScrimState, CallableFunction>;

    constructor() {
        super();
        this.ScrimStateMap = buildScrimStateMap(this.sss);
    }

    readonly handler = async (job: Job): Promise<void> => {
        const jobHandler = this.ScrimStateMap.get(job.name as ScrimState);
        if(jobHandler) {
            RequestContext.create(this.orm.em,async ()=> {
                jobHandler(job.data);
            });
        } else {
            await this.dls.warn(`Scrim State: \`${job.name}\``,"Unknown Scrim State Encountered!");
        }
    }

    jobType(): Jobs {
        return Jobs.SCRIMS;
    }

    onFailed = async (job: Job) => {
        // If the job is meant to retry more, do nothing
        if (job.opts.attempts &&
            job.opts.attempts !== job.attemptsMade) {
            return;
        }
        
        // TODO: We definitely should not be saying ScrimJob to literally any player.
        await this.sis.setCancel(job.data, "ScrimJob error.");
        await this.sss.set(job.data, ScrimState.DONE);
    }
}

const _ScrimWorker = new ScrimWorker();
export { _ScrimWorker as ScrimWorker };

_ScrimWorker.worker.on("failed", _ScrimWorker.onFailed);