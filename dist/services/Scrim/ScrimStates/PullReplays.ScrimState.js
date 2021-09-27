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
exports.pullReplays = void 0;
const inversify_config_1 = require("../../inversify.config");
const discord_1 = require("@typeit/discord");
const types_1 = require("../../types");
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
class PullReplaysScrimState {
    constructor() {
        this.pullReplays = async (scrim) => {
            var _a, _b, _c;
            const user = await this.discordClient.users.fetch(scrim.hostDiscordId);
            const player = await this.sis.getSubmitter(scrim);
            await this.ls.debug(JSON.stringify(scrim.replayUploadResponses, null, 2), "PULL_REPLAYS");
            if (!player) {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.RESET_REPLAYS);
                return;
            }
            // Upload the replay files
            const bcUploadResponse = [];
            try {
                bcUploadResponse.push(...await this.sis.getReplayUploadResponses(scrim));
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, `${scrim.state} ${(_a = user.tag) !== null && _a !== void 0 ? _a : ""} Failed to upload replays.`);
                throw e;
            }
            // Download the replay files
            const responses = [];
            try {
                for (const upload of bcUploadResponse) {
                    responses.push(await this.ballchasingService.downloadReplay(upload.id));
                }
                if (responses.some(e => { var _a; return ((_a = e.body) === null || _a === void 0 ? void 0 : _a.status) === "pending"; })) {
                    throw new Error("Some replays are still pending.");
                }
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, `${scrim.state} ${(_b = user.tag) !== null && _b !== void 0 ? _b : ""} Failed to download replays.`);
                throw e;
            }
            // Attempt to parse the replay files
            // We catch this because we don't want this stage to force a retry loop
            // Instead we just want to immediately reset replays
            const bcApiResponses = [];
            try {
                for (const response of responses) {
                    bcApiResponses.push(await this.ballchasingService.getReplayStatsFromResponse(response));
                }
                await this.sis.pushReplayDownloadResponses(scrim, bcApiResponses);
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, `${scrim.state} ${(_c = user.tag) !== null && _c !== void 0 ? _c : ""} Failed to parse replays.`);
                await this.sis.setResetReplaysReason(scrim, "There was an error while attempting to parse your replays. Usually this means that one of your replays featured players switching teams after `GO!`.");
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.RESET_REPLAYS);
                return;
            }
            // We made it out alright
            await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CHECK_REPLAYS);
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], PullReplaysScrimState.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], PullReplaysScrimState.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BallchasingService),
    __metadata("design:type", Object)
], PullReplaysScrimState.prototype, "ballchasingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], PullReplaysScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], PullReplaysScrimState.prototype, "sis", void 0);
const _scrimStateFunc = new PullReplaysScrimState();
exports.pullReplays = _scrimStateFunc.pullReplays.bind(_scrimStateFunc);
