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
exports.ReviewCommand = void 0;
const inversify_config_1 = require("../../../services/inversify.config");
const discord_1 = require("@typeit/discord");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const types_1 = require("../../../services/types");
const OrgTeam_1 = require("../../../models/db/Enums/OrgTeam");
class ReviewCommand {
    async review(command) {
        const allDevs = await this.playerService.getPlayersByOrgTeam(OrgTeam_1.OrgTeam.MLEDB_ADMIN);
        const randomDev = allDevs[Math.floor(Math.random() * allDevs.length)];
        command.reply(`The lucky winner is <@${randomDev.discordId}>`);
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], ReviewCommand.prototype, "playerService", void 0);
__decorate([
    (0, discord_1.Command)("review"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Find a developer to review your code",
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], ReviewCommand.prototype, "review", null);
exports.ReviewCommand = ReviewCommand;
