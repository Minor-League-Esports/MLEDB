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
exports.resetReplays = void 0;
const inversify_config_1 = require("../../inversify.config");
const discord_1 = require("@typeit/discord");
const types_1 = require("../../types");
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
class ResetReplaysScrimState {
    constructor() {
        this.resetReplays = async (scrim) => {
            if (scrim.submitterDiscordId) {
                const user = await this.discordClient.users.fetch(scrim.submitterDiscordId);
                if (scrim.resetReplaysReason) {
                    user === null || user === void 0 ? void 0 : user.send(await this.des.getGenericEmbed("Your replay submission has been reset for the following reasons.", scrim.resetReplaysReason, scrim.league));
                }
                else {
                    user === null || user === void 0 ? void 0 : user.send(await this.des.getGenericEmbed("Your replay submission has been reset.", undefined, scrim.league));
                }
            }
            const replayMessage = await this.sis.getReplayMessage(scrim);
            if (replayMessage === null || replayMessage === void 0 ? void 0 : replayMessage.deletable) {
                replayMessage.delete();
            }
            await this.sis.resetReplays(scrim);
            await this.sis.clearCollectConfirmationFrom(scrim);
            await this.sss.queueJob(scrim, ScrimState_1.ScrimState.AWAITING_REPLAYS);
            return;
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], ResetReplaysScrimState.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], ResetReplaysScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], ResetReplaysScrimState.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], ResetReplaysScrimState.prototype, "discordClient", void 0);
const _scrimStateFunc = new ResetReplaysScrimState();
exports.resetReplays = _scrimStateFunc.resetReplays.bind(_scrimStateFunc);
