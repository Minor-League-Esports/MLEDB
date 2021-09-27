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
exports.MLECommand = void 0;
const discord_js_1 = require("discord.js");
const types_1 = require("../../services/types");
const inversify_config_1 = require("../../services/inversify.config");
class ServiceWrapper {
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], ServiceWrapper.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ContextService),
    __metadata("design:type", Object)
], ServiceWrapper.prototype, "cs", void 0);
let serviceWrap;
function MLECommand(errorMsg = "Sorry, we've encountered an error") {
    return (target, key, descriptor) => {
        if (!serviceWrap)
            serviceWrap = new ServiceWrapper();
        const method = descriptor.value;
        descriptor.value = async function (...args) {
            const message = args[0];
            try {
                let guild, channel;
                if (message.channel instanceof discord_js_1.TextChannel) {
                    guild = message.channel.guild.name;
                    channel = message.channel.name;
                    serviceWrap.cs.set("discord:CommandGuild", message.channel.guild);
                    serviceWrap.cs.set("discord:CommandChannel", message.channel);
                }
                else {
                    guild = "DMs";
                    channel = "DMs";
                }
                await serviceWrap.ls.log(JSON.stringify({
                    user: message.author.tag,
                    guild,
                    channel,
                    command: args[0].content
                }), "Command Run");
                const result = await method.apply(this, args);
                return result;
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await message.reply(errorMsg);
                serviceWrap.ls.warn(e.message);
            }
        };
        return descriptor;
    };
}
exports.MLECommand = MLECommand;
