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
exports.RunSalariesCommand = void 0;
const discord_1 = require("@typeit/discord");
const MLECommand_1 = require("../../helpers/MLECommand");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
class RunSalariesCommand {
    async runRanks(command) {
        await command.reply("Now running ranks.");
        await this.salaryCheckService.pingAllValidPlatforms();
        await command.reply("Done running ranks. All player accounts have been checked and player's peak MMRs have been updated.");
    }
    async rankCheck(command) {
        const mleid = command.args["mleid"];
        if (!mleid) {
            await command.reply("You must provide an MLEID.");
            return;
        }
        const mleIDRegex = mleid === null || mleid === void 0 ? void 0 : mleid.toString().match(/^([\d]+)$/);
        if (mleIDRegex) {
            this.salaryCheckService.pingAllValidPlatforms(mleid);
            await command.reply(`All accounts related to ${mleid} have been checked and saved.`);
        }
        else {
            await command.reply("You must provide a valid MLEID.");
        }
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SalaryCheckService),
    __metadata("design:type", Object)
], RunSalariesCommand.prototype, "salaryCheckService", void 0);
__decorate([
    (0, discord_1.Command)("runRanks"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Initiate full league Rocket League MMR checking",
        documentation: {
            verboseDescription: "Initiate full league Rocket League MMR checking, will run in the background and ping you when completed. Saves current MMR for each player's account, and updates player's peak MMRs accordingly"
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], RunSalariesCommand.prototype, "runRanks", null);
__decorate([
    (0, discord_1.Command)("rankCheck :mleid"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Check the Rocket League MMRs for a given MLEID",
        documentation: {
            verboseDescription: "Check the Rocket League MMRs for a given MLEID. Will check MMR for all of their accounts, and update their peak MMR accordingly",
            args: {
                mleid: "The MLEID to check ranks for"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], RunSalariesCommand.prototype, "rankCheck", null);
exports.RunSalariesCommand = RunSalariesCommand;
