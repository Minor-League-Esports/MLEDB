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
exports.FranchiseCommand = void 0;
const discord_1 = require("@typeit/discord");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const types_1 = require("../../../services/types");
const inversify_config_1 = require("../../../services/inversify.config");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
const CollectorHelpers_1 = require("../../helpers/CollectorHelpers");
const Unicode_1 = require("../../../models/db/Enums/Unicode");
const League_1 = require("../../../models/db/Enums/League");
class FranchiseCommand {
    async rankdown(command) {
        const playerDiscordId = command.author.id;
        const player = await this.playerService.getPlayerByDiscordId(playerDiscordId);
        const playerHasNotice = await this.ews.checkPlayerRankdownNotice(player.id);
        if (player.league === League_1.League.FOUNDATION || !playerHasNotice) {
            await command.reply(await this.embedService.getGenericEmbed("You are not eligible for a rank down", "You may only rank down if you have received a notification from me that you are eligible"));
            return;
        }
        const collector = new CollectorHelpers_1.MultiMessageCollectorHelper(command);
        const confirmationText = `${player.name} has accepted a rank down`;
        collector.add(async (message) => {
            if (message.content === confirmationText) {
                await this.eloService.processRankOut(player.id, this.leagueService.getLeagueDown(player.league), false);
                await this.ews.clearPlayerRankdownNotice(player.id);
                return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS];
            }
            else {
                return [CollectorHelpers_1.CollectorHelperExitStatus.FAIL, `Please respond \`${confirmationText}\` to accept.`];
            }
        });
        await command.reply(await this.embedService.getGenericEmbed("You are eligible for a rank down", `Once you rank down, you may be ineligible for playoff series.

${Unicode_1.Unicode.WARNING} ***You will be ranked down immediately, and will be unable to play in games in your current league for this week*** ${Unicode_1.Unicode.WARNING}

If you would like to continue with your rank down, please respond:
\`\`\`${confirmationText}\`\`\``));
        collector.start();
    }
    async rankout(command) {
        var _a, _b;
        const [player, newLeague] = await Promise.all([
            this.playerService.resolvePlayer((_b = (_a = command.mentions.members) === null || _a === void 0 ? void 0 : _a.first()) !== null && _b !== void 0 ? _b : command.args["mention"]),
            this.leagueService.resolveLeague(command.args["league"])
        ]);
        if (!newLeague) {
            await command.channel.send(await this.embedService.getGenericEmbed("Cannot resolve your league mention."));
            return;
        }
        if (newLeague === League_1.League.UNKNOWN) {
            await command.channel.send(await this.embedService.getGenericEmbed(`This command does not work for ${newLeague}`));
            return;
        }
        if (!player) {
            await command.channel.send(await this.embedService.getGenericEmbed("Cannot resolve your player mention."));
            return;
        }
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: await this.embedService.getGenericEmbed("Please confirm this rank out.", `<@${player.discordId}>\n\`OLD:\` ${player.league}\n\`NEW:\` ${newLeague}`)
            },
            onConfirm: {
                message: await this.embedService.getGenericEmbed("I am now processing this rank out.", `<@${player.discordId}>\n\`OLD:\` ${player.league}\n\`NEW:\` ${newLeague}`),
                callback: async () => {
                    const leagueDirection = await this.leagueService.discernLeagueDirection(player.league, newLeague);
                    const up = leagueDirection === 1 ? true : false;
                    await this.eloService.processRankOut(player.id, newLeague, up);
                    command.channel.send(await this.embedService.getGenericEmbed("Rank out processed.", `<@${player.discordId}> is now in ${newLeague}.`));
                }
            },
            onCancel: {
                message: await this.embedService.getGenericEmbed("You have cancelled this rank out.", `<@${player.discordId}>\n\`OLD:\` ${player.league}\n\`NEW:\` ${newLeague}`)
            },
            onTimeOut: {
                message: await this.embedService.getGenericEmbed("Your confirmation of this rank out has timed out.", `<@${player.discordId}>\n\`OLD:\` ${player.league}\n\`NEW:\` ${newLeague}`)
            }
        });
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloService),
    __metadata("design:type", Object)
], FranchiseCommand.prototype, "eloService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloDbService),
    __metadata("design:type", Object)
], FranchiseCommand.prototype, "eloDbService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], FranchiseCommand.prototype, "embedService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], FranchiseCommand.prototype, "dhs", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], FranchiseCommand.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LeagueService),
    __metadata("design:type", Object)
], FranchiseCommand.prototype, "leagueService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EloWorkerService),
    __metadata("design:type", Object)
], FranchiseCommand.prototype, "ews", void 0);
__decorate([
    (0, discord_1.Command)("rankdown"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.PLAYER), (0, RateLimitGuard_1.RateLimitGuard)("rankdown", 10)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.PLAYER,
        description: "Accept a rank down if you are eligible",
        documentation: {
            verboseDescription: "If you have received a notification that you are eligible to rank down, use this command to execute the rank down. This rank down will be **immediate**, and you will be unable to play any more MLE matches in the current week",
        }
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], FranchiseCommand.prototype, "rankdown", null);
__decorate([
    (0, discord_1.Command)("rankout :mention :league"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.LO)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.LO,
        description: "Rank a player into a specific league",
        documentation: {
            verboseDescription: "Manually rank a player into the specified league.",
        }
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], FranchiseCommand.prototype, "rankout", null);
exports.FranchiseCommand = FranchiseCommand;
