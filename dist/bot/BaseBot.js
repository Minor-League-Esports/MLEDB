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
exports.BaseBot = void 0;
const discord_1 = require("@typeit/discord");
const Player_inputs_1 = require("../models/db/Player/Player.inputs");
const inversify_config_1 = require("../services/inversify.config");
const types_1 = require("../services/types");
class BaseBot {
    constructor() {
        this.status = {
            name: "Pocket League",
            type: "PLAYING"
        };
    }
    async onGuildMemberRemove([member]) {
        await this.ls.log(`This guy was yeeted or self yeeted:  ${member.displayName}`);
        const player = await this.playerService.getPlayerByDiscordId(member.id);
        await this.ls.log(`Their previous team was: ${player.team.name}`);
        const playerInput = new Player_inputs_1.PlayerInput();
        playerInput.team = "FP";
        await this.playerService.updatePlayer(playerInput, player.id);
        const player2 = await this.playerService.getPlayerByDiscordId(member.id);
        await this.ls.log(`Their new team is: ${player2.team.name}`);
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], BaseBot.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], BaseBot.prototype, "ls", void 0);
__decorate([
    (0, discord_1.On)("guildMemberRemove"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], BaseBot.prototype, "onGuildMemberRemove", null);
exports.BaseBot = BaseBot;
