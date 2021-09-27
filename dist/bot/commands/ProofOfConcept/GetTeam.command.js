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
exports.GetTeam = void 0;
const core_1 = require("@mikro-orm/core");
const discord_1 = require("@typeit/discord");
const TeamService_1 = require("../../../services/Team/TeamService");
const MLECommand_1 = require("../../helpers/MLECommand");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
class GetTeam {
    async getTeam(command) {
        if (!command.args["mleid"]) {
            await command.reply("MLEID is missing , please use format `!team [mleid]`");
            return;
        }
        const mleid = command.args["mleid"];
        try {
            let team;
            if (mleid === "me") {
                team = await this.teamService.getTeamByPlayerDiscordId(command.author.id);
            }
            else {
                team = await this.teamService.getTeamByMLEID(mleid);
            }
            await command.reply(`You are on the ${team.name} (and they are bad).`);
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
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamService),
    __metadata("design:type", TeamService_1.TeamService)
], GetTeam.prototype, "teamService", void 0);
__decorate([
    (0, discord_1.Command)("team :mleid"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, RateLimitGuard_1.RateLimitGuard)("team", 10), (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "See what team an MLE player is on",
        documentation: {
            verboseDescription: "See what team an MLE player is on",
            args: {
                mleid: "The MLEID of the player to check"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], GetTeam.prototype, "getTeam", null);
exports.GetTeam = GetTeam;
