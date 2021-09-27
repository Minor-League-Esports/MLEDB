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
exports.full = void 0;
const inversify_config_1 = require("../../inversify.config");
const discord_1 = require("@typeit/discord");
const types_1 = require("../../types");
const ScrimState_1 = require("../../../models/internal/Scrim/ScrimState");
class FullScrimState {
    constructor() {
        this.full = async (scrim) => {
            var _a;
            // Delete the player collection message
            const queueMessage = await this.sis.getQueueMessage(scrim);
            if (queueMessage === null || queueMessage === void 0 ? void 0 : queueMessage.deletable) {
                queueMessage.delete();
            }
            // Generate teams and game order
            await this.sis.generateTeams(scrim);
            await this.sis.generateGameOrder(scrim);
            // If this is comp, ask players to check in
            // Await every player checking in before proceeding.
            // Anyone who fails to check in gets scrim banned for 12 hours.
            if (!scrim.isCasual) {
                // We only need lobby info for comp matches
                await this.sis.generateLobbyInfo(scrim);
                const players = await this.sis.getPlayers(scrim);
                await this.sis.setCollectConfirmationFrom(scrim, players);
                const qcOpts = async (player) => {
                    return {
                        timeout: 1000 * 60 * 10,
                        init: {
                            message: await this.des.getEmbed(await this.ses.getOptsQueuePoppedInit(scrim))
                        },
                        onConfirm: {
                            message: await this.des.getEmbed(await this.ses.getOptsQueuePoppedConfirm(scrim)),
                            callback: async () => {
                                await this.sis.collectConfirmation(scrim, player);
                            }
                        },
                        onCancel: {
                            message: await this.des.getEmbed(await this.ses.getOptsQueuePoppedCancel(scrim))
                        },
                        onTimeOut: {
                            message: await this.des.getEmbed(await this.ses.getOptsQueuePoppedTimeOut(scrim))
                        }
                    };
                };
                // send the lobby info to the host
                if (scrim.isHostedByAuthor) {
                    const playerUser = this.discordClient.users.cache.get((await this.sis.getHost(scrim)).discordId);
                    if (playerUser) {
                        await this.dhs.safeDm(playerUser, await this.des.getGenericEmbed("Your hosted scrim has popped.", "Currently waiting for all players to check in.\nHere's your scrim's lobby info message so you can get set up while we wait.\n\n**Please note:** If someone fails to check in, this scrim will be cancelled.", scrim.league));
                        await this.dhs.safeDm(playerUser, await this.des.getEmbed(await this.ses.getOptsLobbyInfo(scrim, playerUser.id)));
                    }
                }
                const confirmations = [];
                for (const player of players) {
                    confirmations.push(this.dhs.getQuickConfirmation(player, await qcOpts(player)));
                }
                await Promise.all(confirmations);
                if (scrim.collectConfirmationFrom.length) {
                    for (const pId of scrim.collectConfirmationFrom) {
                        await this.sms.setQueueBanAndInc(pId, {
                            length: 60 * 60 * 12,
                            reason: "Auto-ban for missing check in on a popped queue."
                        });
                    }
                    await this.sis.setCancelReason(scrim, "One or more players failed to check in to this scrim.");
                    await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CANCEL);
                    return;
                }
            }
            // send every player the lobby info DM
            // the embed getter parses who gets the "lobby creator" field
            for (const playerDiscordId of scrim.playerDiscordIds) {
                (_a = (await this.discordClient.users.fetch(playerDiscordId))) === null || _a === void 0 ? void 0 : _a.send(await this.des.getEmbed(await this.ses.getOptsLobbyInfo(scrim, playerDiscordId)));
            }
            // If sss is casual then we don't care about replays
            // Otherwise we care about replays
            if (scrim.isCasual) {
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.DONE);
            }
            else {
                await this.sis.setBaseScrimPoints(scrim);
                const pendingMessage = await (await this.scs.getPendingChannel(scrim.league))
                    .send(await this.des.getEmbed(await this.ses.getOptsPending(scrim)));
                await this.sis.setPendingMessage(scrim, pendingMessage);
                await this.sss.queueJob(scrim, ScrimState_1.ScrimState.CHECK_REPLAYS);
            }
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimEmbedService),
    __metadata("design:type", Object)
], FullScrimState.prototype, "ses", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimStateService),
    __metadata("design:type", Object)
], FullScrimState.prototype, "sss", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], FullScrimState.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimManagerService),
    __metadata("design:type", Object)
], FullScrimState.prototype, "sms", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimChannelService),
    __metadata("design:type", Object)
], FullScrimState.prototype, "scs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], FullScrimState.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], FullScrimState.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], FullScrimState.prototype, "discordClient", void 0);
const _scrimStateFunc = new FullScrimState();
exports.full = _scrimStateFunc.full.bind(_scrimStateFunc);
