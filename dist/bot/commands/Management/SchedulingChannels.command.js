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
exports.SchedulingCommand = void 0;
const discord_1 = require("@typeit/discord");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const MLECommand_1 = require("../../helpers/MLECommand");
class SchedulingCommand {
    overwritesBot() {
        var _a;
        return [{
                id: (_a = this.discordClient.user) === null || _a === void 0 ? void 0 : _a.id,
                allow: ["MANAGE_CHANNELS", "VIEW_CHANNEL", "SEND_MESSAGES"]
            }];
    }
    overwritesEveryone(command) {
        var _a;
        return [{
                id: (_a = command.guild) === null || _a === void 0 ? void 0 : _a.id,
                deny: ["VIEW_CHANNEL"]
            }];
    }
    overwritesTeam(command, team) {
        var _a;
        return [{
                id: (_a = command.guild) === null || _a === void 0 ? void 0 : _a.roles.cache.find(r => r.name === team.name),
                allow: ["SEND_MESSAGES", "VIEW_CHANNEL"]
            }];
    }
    getCategoryName(matchNum) {
        return `Match ${matchNum}`;
    }
    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    async generate(command) {
        var _a, _b;
        if (command.args["season"] === undefined ||
            isNaN(Number(command.args["season"]))) {
            await command.reply("You must provide a season number.");
            return;
        }
        const seasonNumber = Number(command.args["season"]);
        const seasonMatches = (await this.matchService.getAllMatches(["season", "fixtures.home", "fixtures.away"]))
            .filter(match => match.season.seasonNumber === seasonNumber);
        seasonMatches.sort((a, b) => { return a.matchNumber - b.matchNumber; });
        for (const match of seasonMatches) {
            const categoryName = this.getCategoryName(match.matchNumber);
            const category = await ((_a = command.guild) === null || _a === void 0 ? void 0 : _a.channels.create(categoryName, {
                type: "category",
                permissionOverwrites: [
                    ...this.overwritesBot(),
                    ...this.overwritesEveryone(command)
                ]
            }));
            for (const fixture of match.fixtures) {
                const channelName = `${fixture.home.callsign}-${fixture.away.callsign}`;
                const channel = await ((_b = command.guild) === null || _b === void 0 ? void 0 : _b.channels.create(channelName, {
                    type: "text",
                    parent: category,
                    permissionOverwrites: [
                        ...this.overwritesBot(),
                        ...this.overwritesTeam(command, fixture.home),
                        ...this.overwritesTeam(command, fixture.away)
                    ]
                }));
                if (!channel)
                    throw new Error(`Error creating scheduling channel for fixture with id=${fixture.id}, channelName=${channelName}`);
                await this.fixtureService.updateFixture({ channelId: channel === null || channel === void 0 ? void 0 : channel.id }, fixture.id);
                await this.schedulingChannelService.sendInitialPinnedEmbed(fixture);
            }
        }
        await command.reply("Done!");
    }
    // eslint-disable-next-line @typescript-eslint/explicit-module-boundary-types
    async deleteChannels(command) {
        var _a;
        if (!command.args["season"] ||
            isNaN(Number(command.args["season"]))) {
            await command.reply("You must provide a season number.");
            return;
        }
        const seasonNumber = Number(command.args["season"]);
        const seasonMatches = (await this.matchService.getAllMatches(false))
            .filter(match => match.season.seasonNumber === seasonNumber);
        for (const match of seasonMatches) {
            const categoryName = this.getCategoryName(match.matchNumber);
            const category = (_a = command.guild) === null || _a === void 0 ? void 0 : _a.channels.cache.find(channel => channel.type === "category" && channel.name === categoryName);
            if (!category) {
                continue;
            }
            for (const child of category.children) {
                if (child[1].deletable) {
                    await child[1].delete();
                }
            }
            if (category.deletable) {
                await category.delete();
            }
        }
        await command.reply("Done!");
    }
    async updateSchedulingEmbeds(command) {
        if (!command.args["season"] ||
            isNaN(Number(command.args["season"]))) {
            await command.reply("You must provide a season number.");
            return;
        }
        const seasonNumber = Number(command.args["season"]);
        const season = await this.seasonService.getSeasonByNumber(seasonNumber);
        const matches = await season.matches.init();
        for (const match of matches) {
            const fixtures = await match.fixtures.init();
            for (const fixture of fixtures) {
                await fixture.series.init();
                await this.ls.log(`Fixture:
  id        : ${fixture.id}
  home      : ${fixture.home.name}
  away      : ${fixture.away.name}
  channelId : ${fixture.channelId}`, "Force updating pinned scheduling embed");
                await this.schedulingChannelService.updatePinnedEmbed(fixture);
            }
        }
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], SchedulingCommand.prototype, "discordClient", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.FixtureService),
    __metadata("design:type", Object)
], SchedulingCommand.prototype, "fixtureService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.MatchService),
    __metadata("design:type", Object)
], SchedulingCommand.prototype, "matchService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], SchedulingCommand.prototype, "teamService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SeasonService),
    __metadata("design:type", Object)
], SchedulingCommand.prototype, "seasonService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SchedulingChannelService),
    __metadata("design:type", Object)
], SchedulingCommand.prototype, "schedulingChannelService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], SchedulingCommand.prototype, "ls", void 0);
__decorate([
    (0, discord_1.Command)("generateschedulingchannels :season"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Generate scheduling channels in the LO server",
        documentation: {
            verboseDescription: "Generate scheduling a scheduling channel for each match in the season with proper team names and permissions",
            args: {
                season: "The season for which to generate scheduling channels"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], SchedulingCommand.prototype, "generate", null);
__decorate([
    (0, discord_1.Command)("deleteschedulingchannels :season"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Delete scheduling channels",
        documentation: {
            verboseDescription: "Delete scheduling channels",
            args: {
                season: "The season for which to delete schedling channels"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], SchedulingCommand.prototype, "deleteChannels", null);
__decorate([
    (0, discord_1.Command)("updateSchedulingEmbeds :season"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Update the pinned bot embed containing scheduling information in all scheduling channels",
        documentation: {
            verboseDescription: "Update the pinned bot embed containing scheduling information in all scheduling channels. Use this to manually refresh the information displayed including match from/to, series scheduling, and series stream event information.",
            args: {
                season: "The season for which to force update pinned scheduling embeds"
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], SchedulingCommand.prototype, "updateSchedulingEmbeds", null);
exports.SchedulingCommand = SchedulingCommand;
