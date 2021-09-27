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
exports.done = void 0;
const inversify_config_1 = require("../../inversify.config");
const discord_1 = require("@typeit/discord");
const types_1 = require("../../types");
class DoneScrimState {
    constructor() {
        this.done = async (scrim) => {
            var _a;
            // Purge the scrim from redis before we try to clean up
            // This way if there are any errors for some reason, we've at least killed the scrim entirely
            const isPurged = await this.sms.purgeScrim(scrim);
            if (!isPurged) {
                await this.ls.reportException(new Error("Failed To Purge Scrim"), "Error while purging scrim");
            }
            else {
                Promise.all([
                    this.sis.getSetupMessage(scrim),
                    this.sis.getQueueMessage(scrim),
                    this.sis.getPendingMessage(scrim),
                    this.sis.getReplayMessage(scrim),
                    this.sis.getReplayErrorMessage(scrim)
                ]).then(messages => {
                    for (const m of messages) {
                        if (m === null || m === void 0 ? void 0 : m.deletable) {
                            m.delete();
                        }
                    }
                }).catch(async (e) => {
                    var _a, _b;
                    await this.ls.debug(e === null || e === void 0 ? void 0 : e.message, `${scrim.state} ${(_b = (_a = (await this.discordClient.users.fetch(scrim.hostDiscordId))) === null || _a === void 0 ? void 0 : _a.tag) !== null && _b !== void 0 ? _b : "User not found"} Error while cleaning up messages.`);
                });
                // If the scrim is hosted, we need to add the host to the mailing list
                const toSend = [...scrim.playerDiscordIds];
                if (scrim.isHostedByAuthor) {
                    toSend.push(scrim.hostDiscordId);
                }
                if (scrim.cancelReason) {
                    for (const discordId of toSend) {
                        const user = await this.discordClient.users.fetch(discordId);
                        const embed = await this.des.getGenericEmbed("Scrim cancelled.", scrim.cancelReason, scrim.league);
                        await this.dhs.safeDm(user, embed);
                    }
                }
                else {
                    for (const discordId of toSend) {
                        (_a = (await this.discordClient.users.fetch(discordId))) === null || _a === void 0 ? void 0 : _a.send(await this.des.getEmbed(await this.ses.getOptsQueuingWithTitle(scrim, "Scrim completed.")));
                    }
                }
            }
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimEmbedService),
    __metadata("design:type", Object)
], DoneScrimState.prototype, "ses", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimInteralService),
    __metadata("design:type", Object)
], DoneScrimState.prototype, "sis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimManagerService),
    __metadata("design:type", Object)
], DoneScrimState.prototype, "sms", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], DoneScrimState.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], DoneScrimState.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], DoneScrimState.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], DoneScrimState.prototype, "discordClient", void 0);
const _scrimStateFunc = new DoneScrimState();
exports.done = _scrimStateFunc.done.bind(_scrimStateFunc);
