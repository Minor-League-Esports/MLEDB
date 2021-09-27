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
exports.PreventRankoutCommand = void 0;
const discord_1 = require("@typeit/discord");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const MLECommand_1 = require("../../helpers/MLECommand");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
class PreventRankoutCommand {
    async preventRankout(command) {
        if (!command.args["id"]) {
            await command.reply("Please provide a player identifier");
            return;
        }
        try {
            const player = await this.dhs.resolvePlayerId(command.args["id"]);
            await this.eloWorkerService.preventPlayerRankout(player.id);
            await command.reply(`${player.name} will not change leagues automatically the next time rankouts are processed.`);
        }
        catch (e) {
            if (!(e instanceof Error))
                throw e;
            this.ls.warn(e.message + "\n" + e.stack);
            await command.reply("I couldn't figure out who you were talking about, please make sure you are using a valid MLEID or Discord Mention.");
        }
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], PreventRankoutCommand.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloWorkerService),
    __metadata("design:type", Object)
], PreventRankoutCommand.prototype, "eloWorkerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], PreventRankoutCommand.prototype, "ls", void 0);
__decorate([
    (0, discord_1.Command)("preventRankout :id"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Prevent a player from automatically having their league changed on monday.",
        documentation: {
            verboseDescription: "Prevent a player from automatically having their league changed on monday. *This will only be in effect for a single week, and the player will be handled normally after this coming monday.*",
            args: {
                id: "The player to prevent a rankout for, this can be an MLEID, or a Discord Mention (<@ their discord id >)",
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], PreventRankoutCommand.prototype, "preventRankout", null);
exports.PreventRankoutCommand = PreventRankoutCommand;
