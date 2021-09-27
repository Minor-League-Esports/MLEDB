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
exports.checkPlayers = void 0;
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
const inversify_config_1 = require("../../inversify.config");
const types_1 = require("../../types");
class CheckPlayersScrimState {
    constructor() {
        this.checkPlayers = async (scrim) => {
            // Check if we have any collections, and apply relevant settings.
            const collected = await this.sis.getCollected(scrim);
            if (collected.length) {
                switch (scrim.lastState) {
                    case ScrimState_1.ScrimState.CONFIRM_PINGS:
                        await this.scrimCollectorService.applyConfirmPings(scrim);
                        break;
                    case ScrimState_1.ScrimState.COLLECT_PINGS:
                        await this.scrimCollectorService.applyCollectPings(scrim);
                        break;
                    case ScrimState_1.ScrimState.COLLECT_PLAYERS:
                        await this.scrimCollectorService.applyCollectPlayer(scrim);
                        break;
                }
            }
            // Check to see if applying collections requires cancellation.
            if (scrim.cancelReason) {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
                return;
            }
            // Get confirmation if we already have the pings, otherwise get the pings.
            // getCollectConfirmationFrom clears both of these fields when it's done.
            if (await this.sis.getCollectPingsFrom(scrim)) {
                await this.sis.getCollectConfirmationFrom(scrim)
                    ? await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CONFIRM_PINGS)
                    : await this.sss.queueJob(scrim, ScrimState_1.ScrimState.COLLECT_PINGS);
                return;
            }
            // Update the queue message if necessary.
            if (scrim.isDirty) {
                // we're not editing the message to have the role ping because it won't matter after the initial post
                // you only get pinged one time regardless
                // Added bonus: Fresh scrims will have the ping highlight, might look nice panShrug
                const queueMessage = await this.sis.getQueueMessage(scrim);
                if (!queueMessage) {
                    throw new Error("Could not find QueueMessage");
                }
                await queueMessage.edit(await this.des.getEmbed(await this.ses.getOptsQueuing(scrim)));
                await this.sis.clean(scrim);
            }
            // We only care about the scrim being empty if we're not hosted
            if (!scrim.isHostedByAuthor &&
                await this.sis.isEmpty(scrim)) {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.EMPTY);
                return;
            }
            // We need to reset the host if they left
            // We could also do sss in the following if statement to save some checks,
            // but I do it here because we don't know if other things case about having a working host.
            await this.sis.setRandomHostIfNeeded(scrim);
            // If we're full, move on.
            if (await this.sis.isFull(scrim)) {
                await this.sis.clearCollectConfirmationFrom(scrim);
                await this.sis.clearCollectPingsFrom(scrim);
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.FULL);
                return;
            }
            // We need MOAR PLAYERS
            await this.sss.queueJob(scrim, ScrimState_1.ScrimState.COLLECT_PLAYERS);
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimEmbedService),
    __metadata("design:type", Object)
], CheckPlayersScrimState.prototype, "ses", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], CheckPlayersScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], CheckPlayersScrimState.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimCollectorService),
    __metadata("design:type", Object)
], CheckPlayersScrimState.prototype, "scrimCollectorService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimRoleService),
    __metadata("design:type", Object)
], CheckPlayersScrimState.prototype, "srs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimChannelService),
    __metadata("design:type", Object)
], CheckPlayersScrimState.prototype, "scrimChannelService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], CheckPlayersScrimState.prototype, "des", void 0);
const _scrimStateFunc = new CheckPlayersScrimState();
exports.checkPlayers = _scrimStateFunc.checkPlayers.bind(_scrimStateFunc);
