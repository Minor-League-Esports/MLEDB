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
exports.GiveScrimPointsCommand = void 0;
const inversify_1 = require("inversify");
const discord_1 = require("@typeit/discord");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const MLECommand_1 = require("../../helpers/MLECommand");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const EligibilityData_inputs_1 = require("../../../models/db/EligibilityData/EligibilityData.inputs");
let GiveScrimPointsCommand = class GiveScrimPointsCommand {
    async giveScrimPoints(command) {
        if (!command.args) {
            await command.reply("You need to add arguments here. Please use format `!giveScrimPoints [identification] [pointValue]`");
            return;
        }
        if (!command.args["identification"]) {
            await command.reply("You need to add a player identification. Please use format `!giveScrimPoints [identification] [pointValue]`");
            return;
        }
        if (!command.args["points"]) {
            await command.reply("You need to specify a number of points. Please use format `!giveScrimPoints [identification] [pointValue]`");
            return;
        }
        try {
            const player = await this.dhs.resolvePlayerId(command.args["identification"].toString());
            const points = Number.parseInt(command.args["points"]);
            const eDInput = new EligibilityData_inputs_1.EligibilityDataInput();
            eDInput.player = player.id;
            eDInput.scrimPoints = points;
            eDInput.scrim = -1;
            await this.eds.createEligibilityData(eDInput);
            const embed = await this.des.getGenericEmbed(`${player.name} has been given ${points} scrim points by LO`);
            await command.reply(embed);
        }
        catch (e) {
            const embed = await this.des.getGenericEmbed("Failure to assign Scrim Points. Please check parameters and use format `!giveScrimPoints [identification] [pointValue]`");
            await command.reply(embed);
            return;
        }
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], GiveScrimPointsCommand.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EligibilityDataService),
    __metadata("design:type", Object)
], GiveScrimPointsCommand.prototype, "eds", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], GiveScrimPointsCommand.prototype, "des", void 0);
__decorate([
    (0, discord_1.Command)("giveScrimPoints :identification :points"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Manually gives a player scrim points",
        documentation: {
            verboseDescription: "Gives a player scrim points by specifying both point value and days ago they should have received the points",
            args: {
                identification: "The player you'd like to give scrim points to by MLE ID or mention",
                points: "The amount of points, negative numbers will take away scrim points.",
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], GiveScrimPointsCommand.prototype, "giveScrimPoints", null);
GiveScrimPointsCommand = __decorate([
    (0, inversify_1.injectable)()
], GiveScrimPointsCommand);
exports.GiveScrimPointsCommand = GiveScrimPointsCommand;
