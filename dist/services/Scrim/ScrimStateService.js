"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    Object.defineProperty(o, k2, { enumerable: true, get: function() { return m[k]; } });
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScrimStateService = void 0;
const inversify_1 = require("inversify");
const ScrimState_1 = require("../../models/internal/Scrim/ScrimState");
const types_1 = require("../types");
const discord_1 = require("@typeit/discord");
let ScrimStateService = class ScrimStateService {
    constructor() {
        this.onReady = async () => {
            var _a;
            const scrims = await this.sms.getAllScrims();
            for (const scrim of scrims) {
                try {
                    await this.start(scrim);
                }
                catch (e) {
                    if (!(e instanceof Error))
                        throw e;
                    await this.ls.reportException(e, `${scrim.state} Error re-initializing scrim by ${(_a = (await this.discordClient.users.fetch(scrim.hostDiscordId))) === null || _a === void 0 ? void 0 : _a.tag}.`);
                    await this.sms.purgeScrim(scrim);
                }
            }
        };
        this.start = async (scrim) => {
            var _a;
            switch ((_a = scrim.state) !== null && _a !== void 0 ? _a : ScrimState_1.ScrimState.CHECK_SETTINGS) {
                case ScrimState_1.ScrimState.CHECK_SETTINGS:
                case ScrimState_1.ScrimState.COLLECT_SETTINGS:
                    return await this.queueJob(scrim, ScrimState_1.ScrimState.CHECK_SETTINGS);
                case ScrimState_1.ScrimState.CHECK_PLAYERS:
                case ScrimState_1.ScrimState.COLLECT_PLAYERS:
                case ScrimState_1.ScrimState.COLLECT_PINGS:
                case ScrimState_1.ScrimState.FULL:
                case ScrimState_1.ScrimState.EMPTY:
                    return await this.queueJob(scrim, ScrimState_1.ScrimState.CHECK_PLAYERS);
                case ScrimState_1.ScrimState.CHECK_REPLAYS:
                case ScrimState_1.ScrimState.COLLECT_REPLAYS:
                case ScrimState_1.ScrimState.CONFIRM_REPLAYS:
                case ScrimState_1.ScrimState.PULL_REPLAYS:
                case ScrimState_1.ScrimState.PARSE_REPLAYS:
                case ScrimState_1.ScrimState.VERIFY_REPLAYS:
                case ScrimState_1.ScrimState.SAVE_SCRIM:
                    return await this.queueJob(scrim, ScrimState_1.ScrimState.CHECK_REPLAYS);
                case ScrimState_1.ScrimState.DONE:
                case ScrimState_1.ScrimState.CANCEL:
                case ScrimState_1.ScrimState.AWAITING_REPLAYS:
                    return await this.queueJob(scrim, scrim.state);
                default:
                    await this.sis.setCancelReason(scrim, "Initialization error.");
                    return await this.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
            }
        };
        this.queueJob = async (scrim, state) => {
            await this.scrimQueuePromise;
            await this.scrimQueue.queue.add(state, JSON.stringify(scrim), await this.getJobOpts(scrim.state));
        };
        this.getJobOpts = async (state) => {
            switch (state) {
                // 10 attempts at 30 seconds exponential back off means we'll try for about 4 hours and 20 minutes.
                // It's rather long because it's not uncommon for Ballchasing to have some downtime.
                // I promise the 4:20 thing was a coincidence.
                case ScrimState_1.ScrimState.PULL_REPLAYS:
                case ScrimState_1.ScrimState.AWAITING_REPLAYS:
                    return {
                        removeOnComplete: true,
                        attempts: 10,
                        backoff: {
                            type: "exponential",
                            delay: 30000
                        },
                    };
            }
        };
        this.getJobHandler = async (scrim) => {
            await this.jobHandlerPromise;
            const handler = this.jobHandlerMap.get(scrim.state);
            if (handler) {
                return handler;
            }
            else {
                throw new Error(`${scrim.state} No job handler found, please assign one in the ScrimStateService.`);
            }
        };
        this.scrimQueuePromise = Promise.resolve().then(() => __importStar(require("../../jobs/Scrim/Scrim.Queue"))).then(({ ScrimQueue }) => {
            this.scrimQueue = ScrimQueue;
        });
        this.jobHandlerPromise = Promise.resolve().then(() => __importStar(require("./ScrimStates/ScrimStateFuncs"))).then(({ ScrimStateFuncs }) => {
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
            this.jobHandlerMap = new Map([
                [ScrimState_1.ScrimState.CHECK_SETTINGS, this.checkSettings],
                [ScrimState_1.ScrimState.COLLECT_SETTINGS, this.collectSettings],
                [ScrimState_1.ScrimState.CHECK_PLAYERS, this.checkPlayers],
                [ScrimState_1.ScrimState.COLLECT_PLAYERS, this.collectPlayers],
                [ScrimState_1.ScrimState.COLLECT_PINGS, this.collectPings],
                [ScrimState_1.ScrimState.CONFIRM_PINGS, this.confirmPings],
                [ScrimState_1.ScrimState.FULL, this.full],
                [ScrimState_1.ScrimState.EMPTY, this.empty],
                [ScrimState_1.ScrimState.CHECK_REPLAYS, this.checkReplays],
                [ScrimState_1.ScrimState.RESET_REPLAYS, this.resetReplays],
                [ScrimState_1.ScrimState.AWAITING_REPLAYS, this.awaitingReplays],
                [ScrimState_1.ScrimState.COLLECT_REPLAYS, this.collectReplays],
                [ScrimState_1.ScrimState.PULL_REPLAYS, this.pullReplays],
                [ScrimState_1.ScrimState.PARSE_REPLAYS, this.parseReplays],
                [ScrimState_1.ScrimState.VERIFY_REPLAYS, this.verifyReplays],
                [ScrimState_1.ScrimState.CONFIRM_REPLAYS, this.confirmReplays],
                [ScrimState_1.ScrimState.SAVE_SCRIM, this.saveScrim],
                [ScrimState_1.ScrimState.CANCEL, this.cancel],
                [ScrimState_1.ScrimState.DONE, this.done]
            ]);
        });
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ScrimStateService.prototype, "ls", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], ScrimStateService.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], ScrimStateService.prototype, "sis", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ScrimManagerService),
    __metadata("design:type", Object)
], ScrimStateService.prototype, "sms", void 0);
ScrimStateService = __decorate([
    (0, inversify_1.injectable)(),
    __metadata("design:paramtypes", [])
], ScrimStateService);
exports.ScrimStateService = ScrimStateService;
