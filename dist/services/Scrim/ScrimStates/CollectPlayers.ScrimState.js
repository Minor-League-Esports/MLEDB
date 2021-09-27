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
exports.collectPlayers = void 0;
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
const inversify_config_1 = require("../../inversify.config");
const types_1 = require("../../types");
const CollectorHelpers_1 = require("../../../bot/helpers/CollectorHelpers");
class CollectPlayersScrimState {
    constructor() {
        this.collectPlayers = async (scrim) => {
            const queueMessage = await this.sis.getQueueMessage(scrim);
            if (!queueMessage) {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
                return;
            }
            const collector = new CollectorHelpers_1.MultiMessageCollectorHelper(queueMessage);
            collector.add(this.sis.collectReaction(scrim), {
                collectorType: CollectorHelpers_1.CollectorType.REACTION,
                timeout: 1000 * 60 * 40,
                max: 1,
                filter: (reaction, user) => !user.bot
            });
            collector.finally(async () => {
                if (!scrim.collected.length) {
                    await this.sis.setCancelReason(scrim, "Timed out while waiting for players to join.\nPlease feel free to re-queue.");
                    await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
                }
                else {
                    await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CHECK_PLAYERS);
                }
            });
            collector.start();
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], CollectPlayersScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], CollectPlayersScrimState.prototype, "sis", void 0);
const _scrimStateFunc = new CollectPlayersScrimState();
exports.collectPlayers = _scrimStateFunc.collectPlayers.bind(_scrimStateFunc);
