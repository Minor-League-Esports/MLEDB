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
exports.WhoAmICommand = void 0;
const discord_1 = require("@typeit/discord");
const MLECommand_1 = require("../../helpers/MLECommand");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
class WhoAmICommand {
    async mleid(command) {
        try {
            const player = await this.playerService.getPlayerByDiscordId(command.author.id);
            await command.reply(`You are ${player.name} and your MLEID is ${player.mleid}. Your authentication level is ${await this.authService.getPermissionLevelByDiscordId(command.author.id)}`);
        }
        catch (e) {
            if (!(e instanceof Error))
                throw e;
            await command.reply("You do not appear to be in MLE!");
            this.ls.warn(e.message);
        }
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], WhoAmICommand.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.AuthenticationService),
    __metadata("design:type", Object)
], WhoAmICommand.prototype, "authService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], WhoAmICommand.prototype, "teamService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FranchiseStaffService),
    __metadata("design:type", Object)
], WhoAmICommand.prototype, "franchiseStaffService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], WhoAmICommand.prototype, "ls", void 0);
__decorate([
    (0, discord_1.Command)("mleid"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, RateLimitGuard_1.RateLimitGuard)("mleid", 10), (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER,
        description: "Returns your MLEID",
        documentation: {
            verboseDescription: "Returns your MLEID, useful for running other commands that require MLEIDs"
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], WhoAmICommand.prototype, "mleid", null);
exports.WhoAmICommand = WhoAmICommand;
