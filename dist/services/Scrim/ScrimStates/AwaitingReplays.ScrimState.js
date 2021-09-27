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
exports.awaitingReplays = void 0;
const inversify_config_1 = require("../../inversify.config");
const discord_1 = require("@typeit/discord");
const types_1 = require("../../types");
class AwaitingReplaysScrimState {
    constructor() {
        this.awaitingReplays = async (scrim) => {
            var _a;
            await this.ls.debug(`${(_a = (await this.discordClient.users.fetch(scrim.hostDiscordId)).tag) !== null && _a !== void 0 ? _a : "User not found"}`, scrim.state);
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], AwaitingReplaysScrimState.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], AwaitingReplaysScrimState.prototype, "discordClient", void 0);
const _scrimStateFunc = new AwaitingReplaysScrimState();
exports.awaitingReplays = _scrimStateFunc.awaitingReplays.bind(_scrimStateFunc);
