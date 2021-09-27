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
exports.RateLimitGuard = void 0;
const inversify_config_1 = require("../../services/inversify.config");
const types_1 = require("../../services/types");
const discord_js_1 = require("discord.js");
class RateGuard {
    Init(commandId, timeout) {
        return async ([message], client, next) => {
            const result = await this.rateLimitService.limit(message.author.id, commandId, timeout);
            if (result.success) {
                await next();
            }
            else {
                const response = new discord_js_1.MessageEmbed()
                    .setTitle("Please wait!")
                    .setDescription(`You must wait another \`${result.secondsLeft}\` seconds before you can run this command again.`)
                    .setFooter(`${await this.brandingService.getRandomFooter()} · ${new Date().toLocaleString("en-US", { timeZone: "America/New_York" })}`);
                await message.reply(response);
            }
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.RateLimitService),
    __metadata("design:type", Object)
], RateGuard.prototype, "rateLimitService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], RateGuard.prototype, "brandingService", void 0);
const output = new RateGuard();
exports.RateLimitGuard = output.Init.bind(output);
