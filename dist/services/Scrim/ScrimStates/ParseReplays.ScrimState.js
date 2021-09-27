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
exports.parseReplays = void 0;
const discord_1 = require("@typeit/discord");
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
const inversify_config_1 = require("../../inversify.config");
const types_1 = require("../../types");
class ParseReplaysScrimState {
    constructor() {
        this.parseReplays = async (scrim) => {
            var _a;
            const user = await this.discordClient.users.fetch(scrim.hostDiscordId);
            const player = await this.sis.getSubmitter(scrim);
            if (!player) {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.RESET_REPLAYS);
                return;
            }
            const seriesReplays = [];
            try {
                for (const apiResponse of await this.sis.getReplayDownloadResponses(scrim)) {
                    seriesReplays.push(await this.ballchasingService.mapReplayStats(apiResponse));
                }
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, `${scrim.state} ${(_a = user.tag) !== null && _a !== void 0 ? _a : ""} Failed to map replays.`);
                await this.sis.setResetReplaysReason(scrim, "There was an error while trying to parse replays. Usually this means somebody played on an unreported account.");
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.RESET_REPLAYS);
                return;
            }
            await this.sis.setCollectConfirmationFrom(scrim, [player]);
            await this.sis.setSeriesReplays(scrim, seriesReplays);
            await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CHECK_REPLAYS);
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ParseReplaysScrimState.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], ParseReplaysScrimState.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BallchasingService),
    __metadata("design:type", Object)
], ParseReplaysScrimState.prototype, "ballchasingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], ParseReplaysScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], ParseReplaysScrimState.prototype, "sis", void 0);
const _scrimStateFunc = new ParseReplaysScrimState();
exports.parseReplays = _scrimStateFunc.parseReplays.bind(_scrimStateFunc);
