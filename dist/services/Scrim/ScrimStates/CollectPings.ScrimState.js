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
exports.collectPings = void 0;
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
const inversify_config_1 = require("../../inversify.config");
const types_1 = require("../../types");
const CollectorHelpers_1 = require("../../../bot/helpers/CollectorHelpers");
class CollectPingsScrimState {
    constructor() {
        this.collectPings = async (scrim) => {
            const queueMessage = await this.sis.getQueueMessage(scrim);
            if (!queueMessage) {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
                return;
            }
            const pingedUser = await this.sis.getCollectPingsFrom(scrim);
            if (!pingedUser) {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
                return;
            }
            const pingsMessage = await queueMessage.channel
                .send({
                content: `<@${pingedUser.discordId}>`,
                embed: await this.des.getGenericEmbed("Please send a single message, pinging every player you want to add to this scrim.", undefined, scrim.league)
            });
            const collector = new CollectorHelpers_1.MultiMessageCollectorHelper(pingsMessage);
            collector.add(this.sis.collectMessage(scrim, false), {
                collectorType: CollectorHelpers_1.CollectorType.MESSAGE,
                collectorTarget: pingsMessage,
                timeout: 1000 * 30,
                max: 1,
                filter: (m) => m.author.id === pingedUser.discordId,
            });
            collector.finally(async () => {
                if (pingsMessage.deletable) {
                    pingsMessage.delete();
                }
                if (!scrim.collected.length) {
                    await this.sis.clearCollected(scrim);
                    await this.sis.clearCollectPingsFrom(scrim);
                }
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CHECK_PLAYERS);
            });
            collector.start();
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], CollectPingsScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], CollectPingsScrimState.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], CollectPingsScrimState.prototype, "des", void 0);
const _scrimStateFunc = new CollectPingsScrimState();
exports.collectPings = _scrimStateFunc.collectPings.bind(_scrimStateFunc);
