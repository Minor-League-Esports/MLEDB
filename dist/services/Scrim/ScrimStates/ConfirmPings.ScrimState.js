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
exports.confirmPings = void 0;
const inversify_config_1 = require("../../inversify.config");
const types_1 = require("../../types");
const CollectorHelpers_1 = require("../../../bot/helpers/CollectorHelpers");
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
class ConfirmPingsScrimState {
    constructor() {
        this.confirmPings = async (scrim) => {
            const pingsMessage = await this.sis.getPingsMessage(scrim);
            if (!pingsMessage) {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
                return;
            }
            const confirmationMessage = await pingsMessage.channel.send(await this.des.getEmbed(await this.ses.getOptsQueuingConfirmPings(scrim)));
            this.ses.prepMessageQueuingConfirmPings(confirmationMessage);
            const collectFrom = await this.sis.getCollectConfirmationFrom(scrim);
            const collector = new CollectorHelpers_1.MultiMessageCollectorHelper(confirmationMessage);
            collector.add(this.sis.collectReaction(scrim), {
                collectorType: CollectorHelpers_1.CollectorType.REACTION,
                collectorTarget: confirmationMessage,
                timeout: 30000,
                max: collectFrom.length,
                filter: (reaction, user) => collectFrom.map(e => e.discordId).includes(user.id)
            });
            collector.finally(async () => {
                if (pingsMessage.deletable) {
                    pingsMessage.delete();
                }
                if (confirmationMessage.deletable) {
                    confirmationMessage.delete();
                }
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CHECK_PLAYERS);
            });
            collector.start();
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimEmbedService),
    __metadata("design:type", Object)
], ConfirmPingsScrimState.prototype, "ses", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], ConfirmPingsScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], ConfirmPingsScrimState.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], ConfirmPingsScrimState.prototype, "des", void 0);
const _scrimStateFunc = new ConfirmPingsScrimState();
exports.confirmPings = _scrimStateFunc.confirmPings.bind(_scrimStateFunc);
