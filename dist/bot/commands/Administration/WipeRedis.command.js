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
exports.WipeRedisCommand = void 0;
const discord_1 = require("@typeit/discord");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const RateLimitGuard_1 = require("../../guards/RateLimitGuard");
const CollectorHelpers_1 = require("../../helpers/CollectorHelpers");
const discord_js_1 = require("discord.js");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const League_1 = require("../../../models/db/Enums/League");
const Unicode_1 = require("../../../models/db/Enums/Unicode");
class WipeRedisCommand {
    async requestQueueWipe(message) {
        const embed = new discord_js_1.MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(League_1.League.UNKNOWN))
            .setTitle(`${message.author.username} has requested a queue wipe`)
            .setDescription(`Please confirm with ${Unicode_1.Unicode.CHECKMARK_GREEN}`);
        await message.channel.send("<@&808032074220306432>");
        const embedMessage = await message.channel.send(embed);
        const collector = new CollectorHelpers_1.MultiMessageCollectorHelper(message);
        collector.add(async (reaction, user) => {
            var _a, _b;
            if (!((_b = (await ((_a = message === null || message === void 0 ? void 0 : message.guild) === null || _a === void 0 ? void 0 : _a.members.fetch(user.id)))) === null || _b === void 0 ? void 0 : _b.roles.resolveID("808032074220306432"))) {
                return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT];
            }
            else {
                await this._wipe();
                await message.channel.send("Queue has been wiped");
                if (embedMessage.deletable)
                    await embedMessage.delete();
                if (message.deletable)
                    await message.delete();
                return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS];
            }
        }, {
            collectorTarget: embedMessage,
            filter: () => true,
            timeout: 600000 // 10 minutes
        });
    }
    async wipeQueue(message) {
        await this._wipe();
        await message.reply("Done.");
    }
    async _wipe() {
        return new Promise((resolve) => {
            const stream = this.redis.scanStream({ match: "scrim*" });
            const pipeline = this.redis.pipeline();
            stream.on("data", async (keys) => {
                pipeline.del(...keys);
            });
            stream.on("end", async () => {
                await pipeline.exec();
                resolve();
            });
        });
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], WipeRedisCommand.prototype, "brandingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.Redis),
    __metadata("design:type", Object)
], WipeRedisCommand.prototype, "redis", void 0);
__decorate([
    (0, discord_1.Command)("requestQueueWipe"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.PLAYER), (0, RateLimitGuard_1.RateLimitGuard)("requestQueueWipe", 1200) // 5 minutes
    ),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.PLAYER,
        description: "Request to wipe all current scrim information from the queue",
        documentation: {
            verboseDescription: "This command will ask a developer to approve clearing the scrim queue, you can use it if you are experiencing problems trying to queue for scrims",
        }
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], WipeRedisCommand.prototype, "requestQueueWipe", null);
__decorate([
    (0, discord_1.Command)("wipeQueue"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Wipe all current scrim information from the queue",
        documentation: {
            verboseDescription: "This command will wipe all current queues, and scrims, allowing stuck players to be unstuck",
        }
    }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], WipeRedisCommand.prototype, "wipeQueue", null);
exports.WipeRedisCommand = WipeRedisCommand;
