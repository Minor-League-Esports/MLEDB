import {inject, injectable} from "inversify";
import {ScrimInternal} from "../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../models/internal/Scrim/ScrimState";
import {TYPES} from "../types";
import {IScrimManagerService} from "./ScrimManagerService";
import {IScrimInternalService} from "./ScrimInternalService";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import {ScheduledQueue} from "../../jobs/helpers";
import {JobsOptions} from "bullmq";
import {Client} from "@typeit/discord";
import {IScrimCollectorService} from "./ScrimCollectorService";
import {IScrimPendingService} from "./ScrimPendingService";
import {IScrimQueuingService} from "./ScrimQueuingService";
import {IScrimSetupService} from "./ScrimSetupService";
import {IBallchasingService} from "../Ballchasing/BallchasingService";
import {IPlayerService} from "../Player/PlayerService";
import {IScrimChannelService} from "./ScrimChannelService";

export type ScrimStateFunction = (scrim: ScrimInternal) => Promise<void>;

export interface IScrimStateService {

    /**
     * Restart all ongoing scrims after a bot restart.
     * Primarily meant to ensure collectors stay open.
     */
    onReady: () => Promise<void>;

    /**
     * Discern the safest state to start at using the scrim's current state.
     */
    start: ScrimStateFunction;

    /**
     * Save a copy of the scrim to Redis so we can restart ongoing scrims if the app goes down.
     * Get the state's JobsOptions, and add a new job to the queue.
     */
    queueJob: (scrim: ScrimInternal, state: ScrimState) => Promise<void>;

    /**
     * Get retry logic for any given scrim state.
     */
    getJobOpts: (state: ScrimState) => Promise<JobsOptions>;

    /**
     * Get the job handler for any given scrim state.
     */
    getJobHandler: (scrim: ScrimInternal) => Promise<CallableFunction>;
}

@injectable()
export class ScrimStateService implements IScrimStateService {
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.BallchasingService) ballchasingService: IBallchasingService;

    @inject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @inject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @inject(TYPES.ScrimCollectorService) scrimCollectorService: IScrimCollectorService;
    @inject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;

    // TODO: make these all a single service, since all they do is embeds
    @inject(TYPES.ScrimSetupService) scrimSetupService: IScrimSetupService;
    @inject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    @inject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;

    private scrimQueue: ScheduledQueue;
    private scrimQueuePromise: Promise<void>;
    private statePromise: Promise<void>;

    private jobHandlerMap: Map<ScrimState, CallableFunction>;
    /**
     * Send the setupMessage, update scrim settings, then collect more settings or move on.
     */
    private checkSettings: ScrimStateFunction;
    /**
     * Collect a new setting and then loop back into CHECK_SETTINGS.
     */
    private collectSettings: ScrimStateFunction;
    /**
     * Send the queueMessage, update scrim settings, then collect more players or move on.
     */
    private checkPlayers: ScrimStateFunction;
    /**
     * Collect a new player and then loop back into CHECK_PLAYERS.
     */
    private collectPlayers: ScrimStateFunction;
    /**
     * Ping the reactor asking for them to ping their teammates.
     * Collect a single message and then loop back into CHECK_PLAYERS.
     */
    private collectPings: ScrimStateFunction;
    /**
     * Collect reactions from all pinged players.
     * Once we collect enough reactions, or we time out, loop back into CHECK_PLAYERS
     */
    private confirmPings: ScrimStateFunction;
    /**
     * Generate teams, game order, and lobby info. Send lobby DMs to all players.
     */
    private full: ScrimStateFunction;
    /**
     * Close the scrim.
     */
    private empty: ScrimStateFunction;
    /**
     * Step through collecting, uploading, downloading, and verifying replays.
     * Once complete, save the scrim to the database.
     *
     * If any replays are errored after processing, scrap our collection and ask for replays again.
     */
    private checkReplays: ScrimStateFunction;
    /**
     * Perform clean up on failed replays, and send a DM to the submitter with a reason for failure.
     */
    private resetReplays: ScrimStateFunction;
    /**
     * this happens in a command because we need the command message and passing it down the existing chain is awkward.
     */
    private awaitingReplays: ScrimStateFunction;
    /**
     * this happens in a command because we need the command message and passing it down the existing chain is awkward.
     */
    private collectReplays: ScrimStateFunction;
    /**
     * Try to download replays and save the data.
     */
    private pullReplays: ScrimStateFunction;
    /**
     * Try to parse replays.
     */
    private parseReplays: ScrimStateFunction;
    /**
     * Perform internal verifications of replays.
     *
     * TODO: Check lineups to ensure we have all the correct games.
     * TODO: Check timestamps to ensure replays are not stale.
     */
    private verifyReplays: ScrimStateFunction;
    /**
     * Ask the player to verify that the replays appear correct.
     */
    private confirmReplays: ScrimStateFunction;
    /**
     * Save the scrim to the database.
     */
    private saveScrim: ScrimStateFunction;
    /**
     * Ensure there is a cancel reason set.
     */
    private cancel: ScrimStateFunction;
    /**
     * Clean up all the messages we left around.
     * Purge the scrim from redis.
     *
     * TODO: Post replay results somewhere, if available.
     */
    private done: ScrimStateFunction;

    constructor() {
        this.scrimQueuePromise = import("../../jobs/Scrim/Scrim.Queue").then(({ScrimQueue}) => {
            this.scrimQueue = ScrimQueue;
        });


        this.statePromise = import("./ScrimStates/ScrimStateFuncs").then(({ScrimStateFuncs}) => {
            this.checkSettings = ScrimStateFuncs.checkSettings;
            this.collectSettings = ScrimStateFuncs.collectSettings;
            this.checkPlayers = ScrimStateFuncs.checkPlayers;
            this.collectPlayers = ScrimStateFuncs.collectPlayers;
            this.collectPings = ScrimStateFuncs.collectPings;
            this.confirmPings = ScrimStateFuncs.confirmPings;
            this.full = ScrimStateFuncs.full;
            this.empty = ScrimStateFuncs.empty;
            this.checkReplays = ScrimStateFuncs.checkReplays;
            this.resetReplays = ScrimStateFuncs.resetReplays;
            this.awaitingReplays = ScrimStateFuncs.awaitingReplays;
            this.collectReplays = ScrimStateFuncs.collectReplays;
            this.parseReplays = ScrimStateFuncs.parseReplays;
            this.pullReplays = ScrimStateFuncs.pullReplays;
            this.verifyReplays = ScrimStateFuncs.verifyReplays;
            this.confirmReplays = ScrimStateFuncs.confirmReplays;
            this.saveScrim = ScrimStateFuncs.saveScrim;
            this.cancel = ScrimStateFuncs.cancel;
            this.done = ScrimStateFuncs.done;
            this.jobHandlerMap = new Map<ScrimState, CallableFunction>(
                [
                    [ScrimState.CHECK_SETTINGS, this.checkSettings],
                    [ScrimState.COLLECT_SETTINGS, this.collectSettings],
                    [ScrimState.CHECK_PLAYERS, this.checkPlayers],
                    [ScrimState.COLLECT_PLAYERS, this.collectPlayers],
                    [ScrimState.COLLECT_PINGS, this.collectPings],
                    [ScrimState.CONFIRM_PINGS, this.confirmPings],
                    [ScrimState.FULL, this.full],
                    [ScrimState.EMPTY, this.empty],
                    [ScrimState.CHECK_REPLAYS, this.checkReplays],
                    [ScrimState.RESET_REPLAYS, this.resetReplays],
                    [ScrimState.AWAITING_REPLAYS, this.awaitingReplays],
                    [ScrimState.COLLECT_REPLAYS, this.collectReplays],
                    [ScrimState.PULL_REPLAYS, this.pullReplays],
                    [ScrimState.PARSE_REPLAYS, this.parseReplays],
                    [ScrimState.VERIFY_REPLAYS, this.verifyReplays],
                    [ScrimState.CONFIRM_REPLAYS, this.confirmReplays],
                    [ScrimState.SAVE_SCRIM, this.saveScrim],
                    [ScrimState.CANCEL, this.cancel],
                    [ScrimState.DONE, this.done]
                ]
            );
        });
    }

    onReady = async (): Promise<void> => {
        await this.statePromise;
        await this.dls.debug("Initializing scrims...");

        const scrims = await this.sms.getAllScrims();
        for (const scrim of scrims) {
            try {
                await this.dls.debug(`Re-starting scrim by ${(await this.discordClient.users.fetch(scrim.hostDiscordId))}...`);
                await this.start(scrim);
            } catch (e) {
                await this.dls.reportException(e, `${scrim.state} Error re-initializing scrim by ${(await this.discordClient.users.fetch(scrim.hostDiscordId))}...`);
                await this.sms.purgeScrim(scrim);
            }
        }

        scrims.length
            ? await this.dls.debug("Finished initializing scrims.")
            : await this.dls.debug("No scrims found.");
    }

    start = async (scrim: ScrimInternal): Promise<void> => {
        await this.statePromise;
        switch (scrim.state ?? ScrimState.CHECK_SETTINGS) {
            case ScrimState.CHECK_SETTINGS:
            case ScrimState.COLLECT_SETTINGS:
                return await this.queueJob(scrim, ScrimState.CHECK_SETTINGS);

            case ScrimState.CHECK_PLAYERS:
            case ScrimState.COLLECT_PLAYERS:
            case ScrimState.COLLECT_PINGS:
            case ScrimState.FULL:
            case ScrimState.EMPTY:
                // We set this because it has to be set to something in order to not time out the collector
                await this.sis.setLastReactor(scrim, scrim.hostDiscordId);
                return await this.queueJob(scrim, ScrimState.CHECK_PLAYERS);

            case ScrimState.CHECK_REPLAYS:
            case ScrimState.COLLECT_REPLAYS:
            case ScrimState.CONFIRM_REPLAYS:
            case ScrimState.PULL_REPLAYS:
            case ScrimState.PARSE_REPLAYS:
            case ScrimState.VERIFY_REPLAYS:
            case ScrimState.SAVE_SCRIM:
                return await this.queueJob(scrim, ScrimState.CHECK_REPLAYS);

            case ScrimState.DONE:
            case ScrimState.CANCEL:
            case ScrimState.AWAITING_REPLAYS:
                return await this.queueJob(scrim, scrim.state);

            default:
                await this.sis.setCancelReason(scrim, "Initialization error.");
                return await this.queueJob(scrim, ScrimState.CANCEL);
        }
    }

    queueJob = async (scrim: ScrimInternal, state: ScrimState): Promise<void> => {
        await this.statePromise;
        await this.sis.setState(scrim, state);
        await this.sms.saveScrimToRedis(scrim);

        await this.scrimQueuePromise;
        await this.scrimQueue.queue.add(scrim.state, scrim, await this.getJobOpts(scrim.state));
    }

    getJobOpts = async (state: ScrimState): Promise<JobsOptions> => {
        await this.statePromise;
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

    getJobHandler = async (scrim: ScrimInternal): Promise<CallableFunction> => {
        await this.statePromise;
        const handler = this.jobHandlerMap.get(scrim.state);
        if (handler) {
            return handler;
        } else {
            throw new Error(`${scrim.state} No job handler found, please assign one in the ScrimStateService.`);
        }
    }
}
