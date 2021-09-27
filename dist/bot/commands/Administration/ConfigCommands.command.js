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
exports.ConfigCommands = void 0;
const discord_1 = require("@typeit/discord");
const MLECommand_1 = require("../../helpers/MLECommand");
const AuthenticationGuard_1 = require("../../guards/AuthenticationGuard");
const AuthenticationTier_1 = require("../../../models/db/Enums/AuthenticationTier");
const RequestContextGuard_1 = require("../../guards/RequestContextGuard");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const ConfigKey_1 = require("../../../models/Enums/db/ConfigKey");
class ConfigCommands {
    async getConfig(command) {
        const { key } = command.args;
        if (!key) {
            await command.reply("Key is missing, please use format: `getConfig [key]`");
            return;
        }
        const configKey = ConfigKey_1.ConfigKey[key.toUpperCase()];
        if (!configKey) {
            await command.reply(`Key \`${key}\` is not an acceptable config key. Please use one of:\n\`\`\`${Object.values(ConfigKey_1.ConfigKey).join(", ")}\`\`\``);
            return;
        }
        const config = await this.configService.getConfigByKey(configKey);
        if (!config) {
            await command.reply(`Key \`${key}\` does not exist in the config table`);
            return;
        }
        await command.reply(`Key \`${config.key}\` has value \`${config.value}\``);
    }
    async setConfig(command) {
        const { key, value } = command.args;
        if (!key) {
            await command.reply("Key is missing, please use format: `setConfig [key] [value]`");
            return;
        }
        if (!value) {
            await command.reply("Value is missing, please use format: `setConfig [key] [value]`");
            return;
        }
        const configKey = ConfigKey_1.ConfigKey[key.toUpperCase()];
        if (!configKey) {
            await command.reply(`Key \`${key}\` is not an acceptable config key. Please use one of:\n\`\`\`${Object.values(ConfigKey_1.ConfigKey).join(", ")}\`\`\``);
            return;
        }
        const config = await this.configService.getConfigByKey(configKey);
        if (config && config.value === value) {
            await command.reply(`Key \`${key}\` already has value \`${config.value}\``);
            return;
        }
        let initMessage;
        let onCompleteMessage;
        const onCancelMessage = "Confirmation cancelled, please use `!setConfig [key] [value]` again if you still wish to set a config";
        const onTimeoutMessage = "Confirmation timed out, please use `!setConfig [key] [value]` again if you still wish to set a config";
        if (!config) {
            initMessage = `Key \`${configKey}\` does not yet exist in the config table. Please confirm that you wish to create this key and set its value to \`${value}\`\nBe sure you read the documentation for this key:\n>>> ${ConfigKey_1.ConfigKeyDocs[configKey]}`;
            onCompleteMessage = `Key ${configKey} has been created and set to ${value}`;
        }
        else {
            initMessage = `Key \`${configKey}\` currently has value \`${config.value}\`. Please confirm that you wish to overwrite this value and set it to \`${value}\`\nBe sure you read the documentation for this key:\n>>> ${ConfigKey_1.ConfigKeyDocs[configKey]}`;
            onCompleteMessage = `Key \`${configKey}\` has been set to \`${value}\``;
        }
        await this.dhs.getQuickConfirmation(command.author, {
            init: {
                message: initMessage,
            },
            onConfirm: {
                message: onCompleteMessage,
                callback: async () => {
                    await this.configService.setConfig(configKey, value);
                    await command.reply(onCompleteMessage);
                }
            },
            onCancel: {
                message: onCancelMessage,
                callback: async () => {
                    await command.reply(onCancelMessage);
                }
            },
            onTimeOut: {
                message: onTimeoutMessage,
                callback: async () => {
                    await command.reply(onTimeoutMessage);
                }
            }
        });
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ConfigService),
    __metadata("design:type", Object)
], ConfigCommands.prototype, "configService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], ConfigCommands.prototype, "dhs", void 0);
__decorate([
    (0, discord_1.Command)("getConfig :key"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Get a config value used to control application behavior",
        documentation: {
            verboseDescription: "Read the value of a row in the `config` table with a given key. This table in used to control behavior across the application (EMILIO, EMILIA, website, etc).",
            args: {
                key: `The key value to read from. Must be one of the following values: \`\`\`${Object.values(ConfigKey_1.ConfigKey).join(", ")}\`\`\``
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], ConfigCommands.prototype, "getConfig", null);
__decorate([
    (0, discord_1.Command)("setConfig :key :value"),
    (0, discord_1.Guard)(RequestContextGuard_1.RequestContextGuard, (0, AuthenticationGuard_1.AuthenticationGuard)(AuthenticationTier_1.AuthenticationTier.ADMIN)),
    (0, discord_1.Infos)({
        authTier: AuthenticationTier_1.AuthenticationTier.ADMIN,
        description: "Set a config value used to control application behavior",
        documentation: {
            verboseDescription: "Set the value of a row in the `config` table with a given key to a given value. This table in used to control behavior across the application (EMILIO, EMILIA, website, etc).",
            args: {
                key: `The key value to read from. Must be one of the following values: \`\`\`${Object.values(ConfigKey_1.ConfigKey).join(", ")}\`\`\``,
                value: "A string containing no spaces. This value will need to be something specifically checked for in the code to control behavior."
            }
        }
    }),
    (0, MLECommand_1.MLECommand)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [discord_1.CommandMessage]),
    __metadata("design:returntype", Promise)
], ConfigCommands.prototype, "setConfig", null);
exports.ConfigCommands = ConfigCommands;
