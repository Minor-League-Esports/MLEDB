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
exports.checkSettings = void 0;
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
const inversify_config_1 = require("../../inversify.config");
const discord_1 = require("@typeit/discord");
const types_1 = require("../../types");
const League_1 = require("../../../models/db/Enums/League");
class CheckSettingsScrimState {
    constructor() {
        this.checkSettings = async (scrim) => {
            var _a, _b;
            // Send the settings message if we haven't already.
            let setupMessage = await this.sis.getSetupMessage(scrim);
            if (!setupMessage) {
                const user = await this.discordClient.users.fetch(scrim.authorDiscordId);
                const safeDm = await this.dhs.safeDm(user, await this.des.getEmbed(await this.ses.getOptsSetup(scrim)), {
                    channel: await this.scrimChannelService.getScrimChannel(scrim.league),
                    message: {
                        content: `${user}`,
                        embed: await this.des.getEmbed(await this.ses.getOptsFailedToDm())
                    }
                });
                if (safeDm.success && safeDm.message) {
                    setupMessage = safeDm.message;
                    await this.sis.setSetupMessage(scrim, setupMessage);
                    this.ses.prepMessageSetup(scrim, setupMessage);
                }
                else {
                    if (!safeDm.success && ((_a = safeDm.message) === null || _a === void 0 ? void 0 : _a.deletable)) {
                        safeDm.message.delete({ timeout: 30000 });
                    }
                    await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
                    return;
                }
            }
            // Check if we have a collected reaction, and apply the relevant setting.
            for (const col of await this.sis.getCollected(scrim)) {
                if (col.emoji && col.user) {
                    await this.scs.applyCollectSettings(scrim);
                }
            }
            // Check to see if applying collections requires cancellation.
            if (scrim.cancelReason) {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
                return;
            }
            // Update the settings message if necessary.
            if (scrim.isDirty) {
                await setupMessage.edit(await this.des.getEmbed(await this.ses.getOptsSetup(scrim)));
                await this.sis.clean(scrim);
            }
            // sss means the last collection was the "I'm Done" collection,
            // So edit the embed to tell them how to confirm.
            if (scrim.collectConfirmationFrom.length) {
                this.ses.prepMessageSetupConfirm(setupMessage);
                await setupMessage.edit(await this.des.getEmbed(await this.ses.getOptsSetupConfirm(scrim)));
            }
            // sss means they have confirmed, so prepare to move on to collecting players.
            if (scrim.hasConfirmed.length) {
                // Set the time and make sure we don't need confirmation
                await this.sis.setCreatedTime(scrim);
                await this.sis.clearCollectConfirmationFrom(scrim);
                // Hosted scrims mean the author is not a player
                if (scrim.isHostedByAuthor) {
                    await this.sis.removePlayer(scrim, await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId));
                }
                // Send the queue message so we can link it to the creator
                // It gets linked automatically in getOptsSetupComplete if it exists
                // If we can find a scrim role, we want to ping it
                // Otherwise just send a regular ol' embed
                let queueMessage;
                const role = await this.srs.getScrimRole(scrim);
                if (role) {
                    queueMessage = await (await this.scrimChannelService.getScrimChannel(scrim.isCasual ? League_1.League.UNKNOWN : scrim.league))
                        .send(`${role}`, await this.des.getEmbed(await this.ses.getOptsQueuing(scrim)));
                }
                else {
                    queueMessage = await (await this.scrimChannelService.getScrimChannel(scrim.isCasual ? League_1.League.UNKNOWN : scrim.league))
                        .send(await this.des.getEmbed(await this.ses.getOptsQueuing(scrim)));
                }
                await this.sis.setQueueMessage(scrim, queueMessage);
                this.ses.prepMessageQueuing(scrim, queueMessage);
                // Don't send a new DM, just edit the one we've been using
                (_b = (await this.sis.getSetupMessage(scrim))) === null || _b === void 0 ? void 0 : _b.edit(await this.des.getEmbed(await this.ses.getOptsSetupComplete(scrim)));
                // Save the current settings for next time the author queues
                await this.sms.saveScrimSettings(scrim);
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CHECK_PLAYERS);
                return;
            }
            // We need more settings.
            // We make it here if we need confirmation, as well.
            await this.sss.queueJob(scrim, ScrimState_1.ScrimState.COLLECT_SETTINGS);
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], CheckSettingsScrimState.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], CheckSettingsScrimState.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ChannelMapService),
    __metadata("design:type", Object)
], CheckSettingsScrimState.prototype, "cms", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], CheckSettingsScrimState.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], CheckSettingsScrimState.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimEmbedService),
    __metadata("design:type", Object)
], CheckSettingsScrimState.prototype, "ses", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], CheckSettingsScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], CheckSettingsScrimState.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimManagerService),
    __metadata("design:type", Object)
], CheckSettingsScrimState.prototype, "sms", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimCollectorService),
    __metadata("design:type", Object)
], CheckSettingsScrimState.prototype, "scs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimChannelService),
    __metadata("design:type", Object)
], CheckSettingsScrimState.prototype, "scrimChannelService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimRoleService),
    __metadata("design:type", Object)
], CheckSettingsScrimState.prototype, "srs", void 0);
const _scrimStateFunc = new CheckSettingsScrimState();
exports.checkSettings = _scrimStateFunc.checkSettings.bind(_scrimStateFunc);
