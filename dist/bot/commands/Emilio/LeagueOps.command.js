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
exports.LeagueOpsCommand = void 0;
const discord_1 = require("@typeit/discord");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
const MLECommand_1 = require("../../helpers/MLECommand");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const Unicode_1 = require("../../../models/db/Enums/Unicode");
class LeagueOpsCommand {
    getRedisKey(key) {
        return `emilio:${key}`;
    }
    async say(command) {
        const rizAndSov = [
            "190866782926536704",
            "112140878637707264"
        ];
        if (rizAndSov.includes(command.author.id)) {
            const channel = command.mentions.channels.first();
            if (channel) {
                channel.send(await this.des.getEmbed({
                    includeBranding: false,
                    desc: command.content.replace(`<#${channel.id}>`, "").replace(`${command.prefix}say`, "").trim()
                }))
                    .catch(e => {
                    this.ls.reportException(e, `Error saying words\n\`IN:\` #${channel.name}\n\`ON:\` ${channel.guild.name}`);
                });
            }
        }
    }
    async report(command) {
        command.react(`${Unicode_1.Unicode.CHECKMARK_GREEN}`);
    }
    async adi(command) {
        const key = this.getRedisKey("adi");
        const key2 = this.getRedisKey("adi2");
        let count = Number(await this.redis.get(key));
        await this.redis.get(key2)
            ? await this.redis.set(key, Math.max(--count, 1))
            : await this.redis.set(key, Math.min(++count, 199));
        if (count >= 199)
            await this.redis.set(key2, +true);
        if (count <= 1)
            await this.redis.del(key2);
        command.channel.send(Unicode_1.Unicode.BRICK.repeat(count));
    }
    async bw(command) {
        const key = this.getRedisKey("bw");
        const bool = Boolean(await this.redis.get(key));
        await this.redis.set(key, bool ? +false : +true);
        bool
            ? command.reply("KISSEWDAKHTKISS")
            : command.reply("Keep it Simple Stupid Except We Don't Actually Know How To Keep It Simple Stupid");
    }
    async kd(command) {
        command.reply("_ _");
    }
    async maple(command) {
        command.reply(":flag_ca: Sorry. :flag_ca:");
    }
    async ondo(command) {
        const responses = [
            "*Does not approve.*",
            "*Probably loves you.*",
            "*Why would you do that?*",
            "*Don't make me rank you out.*",
            "https://cdn.discordapp.com/attachments/532946038080798730/709472004750704711/unknown.png",
            "https://cdn.discordapp.com/attachments/532946038080798730/709472405914910840/unknown.png"
        ];
        command.channel.send(responses[Math.floor(Math.random() * responses.length)]);
    }
    async sleegi(command) {
        const key = this.getRedisKey("sleegi");
        const count = Number(await this.redis.get(key)) || 1;
        await this.redis.set(key, count + 1);
        command.channel.send(`<@125180434924437504> has been pinged ${count} times!`);
    }
    async riz(command) {
        command.channel.send("neck");
    }
    async zb(command) {
        command.channel.send("https://tinyurl.com/rmblmv8");
    }
    async sov(command) {
        command.channel.send("***The Crucifixion of Morality***\n\n*The Crucifixion of Morality is an image of 69 horseshoe crabmen and an alpaca. The alpaca is striking a menacing pose. The 69 horseshoe crabmen are burning.* \nhttps://cdn.mlesports.dev/public/The_Crucifixion_of_Morality.png");
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], LeagueOpsCommand.prototype, "client", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.Redis),
    __metadata("design:type", Object)
], LeagueOpsCommand.prototype, "redis", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordEmbedService),
    __metadata("design:type", Object)
], LeagueOpsCommand.prototype, "des", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], LeagueOpsCommand.prototype, "ls", void 0);
__decorate([
    (0, discord_1.Command)("say"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Speak, boy.",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], LeagueOpsCommand.prototype, "say", null);
__decorate([
    (0, discord_1.Command)("report"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Mark for future reference.",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], LeagueOpsCommand.prototype, "report", null);
__decorate([
    (0, discord_1.Command)("adi :number"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER), (0, RateLimitGuard_1.RateLimitGuard)("lo:adi", 5)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER,
        description: "brick by boring brick",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], LeagueOpsCommand.prototype, "adi", null);
__decorate([
    (0, discord_1.Command)("bw"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER), (0, RateLimitGuard_1.RateLimitGuard)("lo:bw", 5)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER,
        description: "galaxy brain",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], LeagueOpsCommand.prototype, "bw", null);
__decorate([
    (0, discord_1.Command)("kd"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER), (0, RateLimitGuard_1.RateLimitGuard)("lo:kd", 5)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER,
        description: "KD",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], LeagueOpsCommand.prototype, "kd", null);
__decorate([
    (0, discord_1.Command)("maple"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER), (0, RateLimitGuard_1.RateLimitGuard)("lo:maple", 5)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER,
        description: "Oh, Canada...",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], LeagueOpsCommand.prototype, "maple", null);
__decorate([
    (0, discord_1.Command)("ondo"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER), (0, RateLimitGuard_1.RateLimitGuard)("lo:ondo", 5)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER,
        description: "ondofir",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], LeagueOpsCommand.prototype, "ondo", null);
__decorate([
    (0, discord_1.Command)("sleegi"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN), (0, RateLimitGuard_1.RateLimitGuard)("lo:sleegi", 5)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "haha lol sleegi",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], LeagueOpsCommand.prototype, "sleegi", null);
__decorate([
    (0, discord_1.Command)("riz"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER), (0, RateLimitGuard_1.RateLimitGuard)("lo:riz", 5)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER,
        description: "@Riz",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], LeagueOpsCommand.prototype, "riz", null);
__decorate([
    (0, discord_1.Command)("zb"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER), (0, RateLimitGuard_1.RateLimitGuard)("lo:zb", 5)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER,
        description: "ZeeBeeCool",
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], LeagueOpsCommand.prototype, "zb", null);
__decorate([
    (0, discord_1.Command)("soviet"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER), (0, RateLimitGuard_1.RateLimitGuard)("lo:sov", 5)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], LeagueOpsCommand.prototype, "sov", null);
exports.LeagueOpsCommand = LeagueOpsCommand;
