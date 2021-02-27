import {inject, injectable} from "inversify";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../models/internal/Scrim/ScrimState";
import {TYPES} from "../types";
import {IScrimChannelService} from "./ScrimChannelService";
import {IScrimCollectorService} from "./ScrimCollectorService";
import {IScrimManagerService} from "./ScrimManagerService";
import {IScrimPendingService} from "./ScrimPendingService";
import {IScrimQueuingService} from "./ScrimQueuingService";
import {IScrimInternalService} from "./ScrimInternalService";
import {IScrimSetupService} from "./ScrimSetupService";
import {IPlayerService} from "../Player/PlayerService";
import {IBallchasingService} from "../Ballchasing/BallchasingService";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import {ScheduledQueue} from "../../jobs/helpers";
import {JobsOptions} from "bullmq";
import {ScrimStateFuncs} from "./ScrimStates/ScrimStateFuncs";
import {Client} from "@typeit/discord";

export interface IScrimStateService {
    
    scrimQueue: ScheduledQueue;
    scrimQueuePromise: Promise<void>;

    onReady: () => Promise<void>;

    start: (scrim: ScrimInternal, state?: ScrimState) => Promise<void>;

    set: (scrim: ScrimInternal, state: ScrimState) => Promise<void>;

    getJobsOpts: (state: ScrimState) => Promise<JobsOptions>;

    resetReplays: (scrim: ScrimInternal, reason?: string) => Promise<void>;

    checkSettings: (scrim: ScrimInternal) => Promise<void>;

    collectSettings: (scrim: ScrimInternal) => Promise<void>;

    checkPlayers: (scrim: ScrimInternal) => Promise<void>;

    collectPlayers: (scrim: ScrimInternal) => Promise<void>;
    
    collectPings: (scrim: ScrimInternal) => Promise<void>;

    confirmPings: (scrim: ScrimInternal) => Promise<void>;

    full: (scrim: ScrimInternal) => Promise<void>;

    empty: (scrim: ScrimInternal) => Promise<void>;

    checkReplays: (scrim: ScrimInternal) => Promise<void>;

    awaitingReplays: (scrim: ScrimInternal) => Promise<void>;
    
    collectReplays: (scrim: ScrimInternal) => Promise<void>;
    
    pullReplays: (scrim: ScrimInternal) => Promise<void>;

    verifyReplays: (scrim: ScrimInternal) => Promise<void>;
    
    confirmReplays: (scrim: ScrimInternal) => Promise<void>;

    saveScrim: (scrim: ScrimInternal) => Promise<void>;

    cancel: (scrim: ScrimInternal) => Promise<void>;
    
    done: (scrim: ScrimInternal) => Promise<void>;
}

@injectable()
export class ScrimStateService implements IScrimStateService {
    @inject(TYPES.ScrimInteralService) scrimInternalService: IScrimInternalService;
    @inject(TYPES.ScrimCollectorService) scrimCollectorService: IScrimCollectorService;
    @inject(TYPES.ScrimSetupService) scrimSetupService: IScrimSetupService;
    @inject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    @inject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;
    @inject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;

    scrimQueue: ScheduledQueue;
    scrimQueuePromise: Promise<void>;
    constructor() {
        this.scrimQueuePromise = import("../../jobs/Scrim/Scrim.Queue").then(({ScrimQueue}) => {
            this.scrimQueue = ScrimQueue;
        });
    }

    /**
     * Restart all ongoing scrims after a bot restart.
     * Primarily meant to ensure collectors stay open.
     */
    onReady = async (): Promise<void> => {
        await this.dls.debug("Initializing scrims...");

        const scrims = await this.scrimManagerService.getAllScrims();
        for (const scrim of scrims) {
            try {
                await this.dls.debug(`Re-starting scrim by ${(await this.discordClient.users.fetch(scrim.hostDiscordId))}...`);
                await this.start(scrim, scrim.state);
            } catch (e) {
                await this.dls.reportException(e, `${scrim.state} Error re-initializing scrim by ${(await this.discordClient.users.fetch(scrim.hostDiscordId))}...`);
                await this.scrimManagerService.purgeScrim(scrim);
            }
        }

        scrims.length
            ? await this.dls.debug("Finished initializing scrims.")
            : await this.dls.debug("No scrims found.");
    }

    /**
     * Use a scrim's current state to reset it to the safest new state.
     */
    start = async (scrim: ScrimInternal, state = ScrimState.CHECK_SETTINGS): Promise<void> => {
        switch (state) {
            case ScrimState.CHECK_SETTINGS:
            case ScrimState.COLLECT_SETTINGS:
                return await this.set(scrim, ScrimState.CHECK_SETTINGS);

            case ScrimState.CHECK_PLAYERS:
            case ScrimState.COLLECT_PLAYERS:
            case ScrimState.COLLECT_PINGS:
            case ScrimState.FULL:
            case ScrimState.EMPTY:
                // We set this because it has to be set to something in order to not time out the collector
                await this.scrimInternalService.setLastReactor(scrim, scrim.hostDiscordId);
                return await this.set(scrim, ScrimState.CHECK_PLAYERS);

            case ScrimState.CHECK_REPLAYS:
            case ScrimState.COLLECT_REPLAYS:
            case ScrimState.CONFIRM_REPLAYS:
            case ScrimState.PULL_REPLAYS:
            case ScrimState.VERIFY_REPLAYS:
            case ScrimState.SAVE_SCRIM:
                return await this.set(scrim, ScrimState.CHECK_REPLAYS);

            case ScrimState.DONE:
            case ScrimState.CANCEL:
            case ScrimState.AWAITING_REPLAYS:
                return await this.set(scrim, state);

            default:
                await this.scrimInternalService.setCancelReason(scrim, "Initialization error.");
                return await this.set(scrim, ScrimState.CANCEL);
        }
    }

    /**
     * Set the scrim state, save it to redis, and create the next Scrim Job.
     */
    set = async (scrim: ScrimInternal, state: ScrimState): Promise<void> => {
        await this.scrimInternalService.setState(scrim, state);
        await this.scrimManagerService.saveScrimToRedis(scrim);
        await this.scrimQueue.queue.add(scrim.state, scrim, await this.getJobsOpts(scrim.state));
    }

    /**
     * Get retry logic for any given scrim state.
     */
    getJobsOpts = async (state: ScrimState): Promise<JobsOptions> => {
        switch (state) {
            // 10 attempts at 30 seconds exponential back off means we'll try for about 4 hours and 20 minutes.
            // It's rather long because it's not uncommon for Ballchasing to have some downtime.
            // I promise the 4:20 thing was a coincidence. 
            case ScrimState.CHECK_REPLAYS:
            case ScrimState.PULL_REPLAYS:
                return {
                    attempts: 10,
                    backoff: {
                        type: "exponential",
                        delay: 30000
                    }
                };

            default:
                return {
                    attempts: 0
                };
        }
    }

    /**
     * Send the setupMessage, update scrim settings, then collect more settings or move on.
     */
    checkSettings = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.checkSettings(this, scrim);

    /**
     * Collect a new setting and then loop back into CHECK_SETTINGS.
     */
    collectSettings = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.collectSettings(this, scrim);

    /**
     * Send the queueMessage, update scrim settings, then collect more players or move on.
     */
    checkPlayers = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.checkPlayers(this, scrim);

    /**
     * Collect a new player and then loop back into CHECK_PLAYERS.
     */
    collectPlayers = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.collectPlayers(this, scrim);

    /**
     * Ping the reactor asking for them to ping their teammates.
     * Collect a single message and then loop back into CHECK_PLAYERS.
     */
    collectPings = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.collectPings(this, scrim);

    /**
     * Collect reactions from all pinged players.
     * Once we collect enough reactions, or we time out, loop back into CHECK_PLAYERS
     */
    confirmPings = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.confirmPings(this, scrim);

    /**
     * Generate teams, game order, and lobby info. Send lobby DMs to all players.
     */
    full = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.full(this, scrim);

    /**
     * Close the scrim.
     */
    empty = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.empty(this, scrim);

    /**
     * Step through collecting, uploading, downloading, and verifying replays.
     * Once complete, save the scrim to the database.
     *
     * If any replays are errored after processing, scrap our collection and ask for replays again.
     */
    checkReplays = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.checkReplays(this, scrim);

    /**
     * this happens in a command because we need the command message and passing it down the existing chain is awkward.
     */
    awaitingReplays = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.awaitingReplays(this, scrim);

    /**
     * Perform clean up on failed replays, and send a DM to the submitter with a reason for failure.
     */
    resetReplays = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.resetReplays(this, scrim);

    /**
     * this happens in a command because we need the command message and passing it down the existing chain is awkward.
     */
    collectReplays = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.collectReplays(this, scrim);

    /**
     * Try to download replays and save the data.
     */
    pullReplays = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.pullReplays(this, scrim);

    /**
     * Perform internal verifications of replays.
     * 
     * TODO: Check lineups to ensure we have all the correct games.
     * TODO: Check timestamps to ensure replays are not stale.
     */
    verifyReplays = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.verifyReplays(this, scrim);

    /**
     * Ask the player to verify that the replays appear correct.
     */
    confirmReplays = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.confirmReplays(this, scrim);

    /**
     * Save the scrim to the database.
     */
    saveScrim = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.saveScrim(this, scrim);

    /**
     * Ensure there is a cancel reason set.
     */
    cancel = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.cancel(this, scrim);

    /**
     * Clean up all the messages we left around.
     * Purge the scrim from redis.
     *
     * TODO: Post replay results somewhere, if available.
     */
    done = (scrim: ScrimInternal): Promise<void> => ScrimStateFuncs.done(this, scrim);
}
