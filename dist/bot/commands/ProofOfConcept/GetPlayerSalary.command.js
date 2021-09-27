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
exports.GetPlayerSalary = void 0;
const core_1 = require("@mikro-orm/core");
const discord_1 = require("@typeit/discord");
const MLECommand_1 = require("../../helpers/MLECommand");
const types_1 = require("../../../services/types");
const inversify_config_1 = require("../../../services/inversify.config");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
class GetPlayerSalary {
    async TestCommand(command) {
        await command.react("👍");
    }
    // TODO: At some point, write a notnull argument guard
    async getSalary(command) {
        if (!command.args["mleid"]) {
            await command.reply("MLEID is missing, please use format `!salary [mleid]`");
            return;
        }
        const mleid = command.args["mleid"];
        try {
            let player;
            if (mleid === "me") {
                player = await this.playerService.getPlayerByDiscordId(command.author.id);
            }
            else {
                player = await this.playerService.getPlayerByMLEID(mleid, true);
            }
            await command.reply(`The player ${player.name} has a current salary is ${player.salary}!`);
        }
        catch (e) {
            if (e instanceof core_1.NotFoundError) {
                await command.reply("Invalid MLEID given, did you type it correctly?");
                return;
            }
            throw e;
        }
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], GetPlayerSalary.prototype, "playerService", void 0);
__decorate([
    (0, discord_1.Command)("test"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Test if the bot is online"
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], GetPlayerSalary.prototype, "TestCommand", null);
__decorate([
    (0, discord_1.Command)("playerSalary :mleid"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, RateLimitGuard_1.RateLimitGuard)("playerSalary", 10), (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Get the salary of a player in MLE",
        args: {
            mleid: "The MLEID of the player to check"
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], GetPlayerSalary.prototype, "getSalary", null);
exports.GetPlayerSalary = GetPlayerSalary;
