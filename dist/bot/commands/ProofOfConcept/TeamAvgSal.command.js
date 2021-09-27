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
exports.TeamAvgSalCommand = void 0;
const core_1 = require("@mikro-orm/core");
const discord_1 = require("@typeit/discord");
const MLECommand_1 = require("../../helpers/MLECommand");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
class TeamAvgSalCommand {
    async TeamAvgSalary(command) {
        if (!command.args["team"]) {
            await command.reply("team is missing , please use format `!TeamAvgSalary [team]`");
            return;
        }
        const teamName = command.args["team"]; // sets a variable to the "arguments" coming after TeamAvgSalary it is just a string
        try {
            const team = await this.teamService.getTeamByName(teamName);
            const salary = await this.teamService.getAverageSalaryForTeam(team);
            await command.reply(`The ${team.name} have an average salary of ${salary}`);
        }
        catch (e) {
            if (e instanceof core_1.NotFoundError) {
                await command.reply("Invalid team given, did you type it correctly?");
                return;
            }
            throw e;
        }
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], TeamAvgSalCommand.prototype, "teamService", void 0);
__decorate([
    (0, discord_1.Command)("teamAvgSalary :team :league"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, RateLimitGuard_1.RateLimitGuard)("teamAvgSalary", 10), (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Get the average salary for a team",
        documentation: {
            verboseDescription: "Get the average of the salary of all players on a team",
            args: {
                team: "The team to get the average salary for",
                league: "The league within that team to get the average salary for (optional)"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], TeamAvgSalCommand.prototype, "TeamAvgSalary", null);
exports.TeamAvgSalCommand = TeamAvgSalCommand;
