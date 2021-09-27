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
exports.CollectorHelperCommand = void 0;
const discord_1 = require("@typeit/discord");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const MLECommand_1 = require("../../helpers/MLECommand");
const CollectorHelpers_1 = require("../../helpers/CollectorHelpers");
class CollectorHelperCommand {
    async test(command) {
        const collector = new CollectorHelpers_1.MultiMessageCollectorHelper(command);
        const reactFunc = async (reaction) => {
            await reaction.message.reply(`You reacted with: ${reaction.emoji}`);
            return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS];
        };
        const func = async (message) => {
            var _a, _b;
            switch (message.content) {
                case "continue":
                    return [CollectorHelpers_1.CollectorHelperExitStatus.SUCCESS, "Okay, moving to the next function"];
                case "add":
                    await message.channel.send("Adding another text listener!");
                    collector.add(func);
                    break;
                case "react":
                    await message.channel.send(`Adding another reaction listener! It is listening here: https://discord.com/channels/${(_b = (_a = message === null || message === void 0 ? void 0 : message.guild) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : ""}/${message.channel.id}/${message.id}`);
                    collector.add(reactFunc, {
                        collectorType: CollectorHelpers_1.CollectorType.REACTION,
                        collectorTarget: message
                    });
                    break;
                case "kill":
                    return [CollectorHelpers_1.CollectorHelperExitStatus.DIE, "F"];
            }
            return [CollectorHelpers_1.CollectorHelperExitStatus.WAIT];
        };
        collector.add(func);
        collector.finally(async (messages) => {
            await Promise.all(Array.from(messages.entries()).map(async (m) => command.reply(m)));
            await command.reply("This is the following message!");
        });
        await command.reply(`Please say some stuff.
\`\`\`
continue: proceed to next
add: add another copy of the collector function
react: add a reaction collector function
kill: immediately end the collector, and skip the finally function.
\`\`\``);
        collector.start();
    }
}
__decorate([
    (0, discord_1.Command)("collectorDebugOne"),
    (0, discord_1.Guard)((0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Debugging command for the collector helper",
        documentation: {
            verboseDescription: "Debugging command for the collector helper; allows you to see when different events happen"
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], CollectorHelperCommand.prototype, "test", null);
exports.CollectorHelperCommand = CollectorHelperCommand;
