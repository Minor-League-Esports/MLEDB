import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { IConfigService } from "../../../services/Config/ConfigService";
import { ConfigKey } from "../../../models/Enums/db/ConfigKey";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";
import { isExpressionWithTypeArguments } from "typescript";

interface ConfigArgs {
    key: ConfigKey;
    value?: string | null;
}

export abstract class ConfigCommands {
    @lazyInject(TYPES.ConfigService) configService: IConfigService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;

    @Command("getConfig :key")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN),
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "",
        documentation: {
            verboseDescription: ``,
            args: {
            }
        }
    })
    @MLECommand()
    async getConfig(command: CommandMessage): Promise<void> {

        const {key} = command.args;
        if (!key) {
            await command.reply(`Key is missing, please use format: \`getConfig [key]\``);
            return;
        }

        const configKey = ConfigKey[(key as string).toUpperCase() as keyof typeof ConfigKey];
        if (!configKey) {
            await command.reply(`Key \`${key}\` is not an acceptable config key. Please use one of:\n\`\`\`${Object.values(ConfigKey).join(", ")}\`\`\``)
            return;
        }

        const config = await this.configService.getConfigByKey(configKey);
        if (!config) {
            await command.reply(`Key \`${key}\` does not exist in the config table`);
            return;
        }

        await command.reply(`Key \`${config.key}\` has value \`${config.value}\``)
    }

    @Command("setConfig :key :value")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN),
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "",
        documentation: {
            verboseDescription: ``,
            args: {
            }
        }
    })
    @MLECommand()
    async setConfig(command: CommandMessage): Promise<void> {

        const {key, value} = command.args;
        if (!key) {
            await command.reply(`Key is missing, please use format: \`setConfig [key] [value]\``);
            return;
        }
        if (!value) {
            await command.reply(`Value is missing, please use format: \`setConfig [key] [value]\``);
            return;
        }

        const configKey = ConfigKey[(key as string).toUpperCase() as keyof typeof ConfigKey];
        if (!configKey) {
            await command.reply(`Key \`${key}\` is not an acceptable config key. Please use one of:\n\`\`\`${Object.values(ConfigKey).join(", ")}\`\`\``)
            return;
        }

        const config = await this.configService.getConfigByKey(configKey);

        if (config && config.value === value) {
            await command.reply(`Key \`${key}\` already has value \`${config.value}\``);
            return;
        }

        let initMessage: string
        let onCompleteMessage: string;
        const onCancelMessage = "Confirmation cancelled, please use \`!setConfig [key] [value]\` again if you still wish to set a config";
        const onTimeoutMessage = "Confirmation timed out, please use \`!setConfig [key] [value]\` again if you still wish to set a config";
        if (!config) {
            initMessage = `Key \`${configKey}\` does not yet exist in the config table. Please confirm that you wish to create this key and set its value to \`${value}\``;
            onCompleteMessage = `Key ${configKey} has been created and set to ${value}`
        } else {
            initMessage = `Key \`${configKey}\` currently has value \`${config.value}\`. Please confirm that you wish to overwrite this value and set it to \`${value}\``;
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
        })
    }

}