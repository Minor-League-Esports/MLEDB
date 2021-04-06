import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { IConfigService } from "../../../services/Config/ConfigService";

interface ConfigArgs {
    key: string;
    value?: string | null;
}

export abstract class ConfigCommands {
    @lazyInject(TYPES.ConfigService) configService: IConfigService;

    parseCommand = async (command: CommandMessage, valueRequired = false): Promise<ConfigArgs | null> =>  {
        
        const { key, value } = command.args;

        if (!key) {
            await command.reply("Key is missing, please use format `!schedule [key] [value]`");
            return null;
        }

        if (valueRequired) {
            // Parse value manually because DiscordTS doesn't support spaces in arguments
            const tokens = command.commandContent.split(" ");
            let value = tokens.slice(2, tokens.length).join(" ");

            if (!value) return { key, value: null };
        }

        return {key, value};
    };

    @Command("addConfig :key :value")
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
    async addConfig(command: CommandMessage): Promise<void> {

        const args = await this.parseCommand(command, true);
        if (!args) return;
        const {key, value} = args;

        await command.reply(`${key}, ${value}`);

    }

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

    }

    
    @Command("delConfig :key")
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
    async delConfig(command: CommandMessage): Promise<void> {

    }

}