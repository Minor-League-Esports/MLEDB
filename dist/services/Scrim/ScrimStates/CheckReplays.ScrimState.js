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
exports.checkReplays = void 0;
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
const inversify_config_1 = require("../../inversify.config");
const discord_1 = require("@typeit/discord");
const types_1 = require("../../types");
class CheckReplaysScrimState {
    constructor() {
        this.checkReplays = async (scrim) => {
            var _a, _b;
            // If nothing is collected and we don't have replays, we're waiting for someone to run the command.
            const collected = await this.sis.getCollected(scrim);
            if (!collected.length &&
                !(await this.sis.hasCollectedAllReplays(scrim))) {
                await this.ls.debug("Resetting Replays!", "CHECK_REPLAYS");
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.RESET_REPLAYS);
                return;
            }
            // Upload the replays
            if (!(await this.sis.hasUploadedAllReplays(scrim))) {
                await this.ls.debug("Invalid state, replays should be uploaded before entering the CHECK_REPLAYS state. (1)", "CHECK_REPLAYS");
                await this.scrimCollectorService.applyCollectReplays(scrim);
            }
            // If we do not have enough replays, we need to start over.
            if (scrim.replayFilesCollected !== scrim.replayUploadResponses.length) {
                await this.ls.debug("Invalid state, replays should be uploaded before entering the CHECK_REPLAYS state. (2)", "CHECK_REPLAYS");
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.RESET_REPLAYS);
                return;
            }
            // If any replays are errored, we need to ask for new replays and restart.
            // Send a message to ping everyone in the scrim asking for replays, and go back to COLLECT_REPLAYS
            let replayErrorMessage = await this.sis.getReplayErrorMessage(scrim);
            const errors = (await this.sis.getReplayUploadResponses(scrim)).filter(e => !(e.id && e.location) || (e.error && e.error !== "duplicate replay"));
            if (errors.length) {
                if (!replayErrorMessage) {
                    replayErrorMessage = await ((_a = (await this.discordClient.users.fetch(scrim.submitterDiscordId))) === null || _a === void 0 ? void 0 : _a.send(await this.des.getGenericEmbed(`${errors.length} uploaded replay files returned errors from Ballchasing.`, "Replay collection has been cancelled, please try again. Feel free to contact the dev team about this error if it persists.", scrim.league)));
                    await this.ls.debug(`${errors} uploaded replay files returned errors from Ballchasing. Replay collection has been cancelled.\n${JSON.stringify(errors, null, 2)}`, "CHECK_REPLAYS");
                    await this.sis.setReplayErrorMessage(scrim, replayErrorMessage);
                }
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.RESET_REPLAYS);
                return;
            }
            if (replayErrorMessage === null || replayErrorMessage === void 0 ? void 0 : replayErrorMessage.deletable) {
                replayErrorMessage.delete();
            }
            // If we got here then all the replays are processed and accounted for.
            // We need to get the data back from ballchasing now.
            // sss step try...catches itself into going back to CHECK_REPLAYS, 
            // so if it fails we'll end up right here again.
            if (!(await this.sis.hasDownloadedAllReplays(scrim))) {
                await this.ls.debug("Going to PULL_REPLAYS, not all data available.", "CHECK_REPLAYS");
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.PULL_REPLAYS);
                return;
            }
            // Once we've downloaded all the replays, try to parse them.
            // This is separated from downloading because we don't want to endlessly retry parsing.
            if (!scrim.seriesReplays.length) {
                await this.ls.debug("Going to PARSE_REPLAYS.", "CHECK_REPLAYS");
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.PARSE_REPLAYS);
                return;
            }
            // Run internal replay verifications before asking for player verification.
            if (!scrim.replaysVerified) {
                await this.ls.debug("Going to VERIFY_REPLAYS", "CHECK_REPLAYS");
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.VERIFY_REPLAYS);
                return;
            }
            // If we haven't set ourselves up for confirmation, do so
            // Otherwise, apply that confirmation
            if (scrim.lastState === ScrimState_1.ScrimState.CONFIRM_REPLAYS) {
                await this.ls.debug("Confirming Replays.", "CHECK_REPLAYS");
                await this.scrimCollectorService.applyConfirmReplays(scrim);
            }
            else {
                await this.ls.debug("Going to CONFIRM_REPLAYS", "CHECK_REPLAYS");
                const player = await this.playerService.getPlayerByDiscordId(scrim.submitterDiscordId);
                await this.sis.setCollectConfirmationFrom(scrim, [player]);
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CONFIRM_REPLAYS);
                return;
            }
            // If we're back here, that means somebody verified or cancelled.
            // If we got verified, then end it.
            // Otherwise, start the replay process over again.
            if (scrim.hasConfirmed.length) {
                await this.sis.clearCollectConfirmationFrom(scrim);
                await ((_b = (await this.discordClient.users.fetch(scrim.submitterDiscordId))) === null || _b === void 0 ? void 0 : _b.send(await this.des.getEmbed(await this.ses.getOptsSavingReplays(scrim))));
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.SAVE_SCRIM);
                return;
            }
            else {
                await this.sis.setResetReplaysReason(scrim, "You cancelled verification.");
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.RESET_REPLAYS);
                return;
            }
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], CheckReplaysScrimState.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], CheckReplaysScrimState.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], CheckReplaysScrimState.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], CheckReplaysScrimState.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], CheckReplaysScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], CheckReplaysScrimState.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimEmbedService),
    __metadata("design:type", Object)
], CheckReplaysScrimState.prototype, "ses", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimCollectorService),
    __metadata("design:type", Object)
], CheckReplaysScrimState.prototype, "scrimCollectorService", void 0);
const _scrimStateFunc = new CheckReplaysScrimState();
exports.checkReplays = _scrimStateFunc.checkReplays.bind(_scrimStateFunc);
