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
exports.confirmReplays = void 0;
const inversify_config_1 = require("../../inversify.config");
const discord_1 = require("@typeit/discord");
const types_1 = require("../../types");
const CollectorHelpers_1 = require("../../../bot/helpers/CollectorHelpers");
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
class ConfirmReplaysScrimState {
    constructor() {
        this.confirmReplays = async (scrim) => {
            if (!scrim.submitterDiscordId) {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.RESET_REPLAYS);
                return;
            }
            const user = await this.discordClient.users.fetch(scrim.submitterDiscordId);
            if (!user) {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.RESET_REPLAYS);
                return;
            }
            const replayMessage = await this.sis.getReplayMessage(scrim);
            if (replayMessage === null || replayMessage === void 0 ? void 0 : replayMessage.deletable) {
                replayMessage.delete();
            }
            const replayConfirmationMessage = await user.send(await this.des.getEmbed(await this.ses.getOptsPendingReplayConfirm(scrim)));
            this.ses.prepMessagePendingReplayConfirm(replayConfirmationMessage);
            await this.sis.setReplayMessage(scrim, replayConfirmationMessage);
            const collector = new CollectorHelpers_1.MultiMessageCollectorHelper(replayConfirmationMessage);
            collector.add(this.sis.collectReaction(scrim), {
                collectorType: CollectorHelpers_1.CollectorType.REACTION,
                filter: (reaction, user) => user.id === scrim.submitterDiscordId,
                collectorTarget: replayConfirmationMessage,
                timeout: 3600000,
                max: 1
            });
            collector.finally(async () => {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CHECK_REPLAYS);
            });
            collector.start();
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimEmbedService),
    __metadata("design:type", Object)
], ConfirmReplaysScrimState.prototype, "ses", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], ConfirmReplaysScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], ConfirmReplaysScrimState.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], ConfirmReplaysScrimState.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], ConfirmReplaysScrimState.prototype, "discordClient", void 0);
const _scrimStateFunc = new ConfirmReplaysScrimState();
exports.confirmReplays = _scrimStateFunc.confirmReplays.bind(_scrimStateFunc);
