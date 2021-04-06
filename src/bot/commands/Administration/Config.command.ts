import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {MLECommand} from "../../helpers/MLECommand";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {lazyInject} from "../../../services/inversify.config";
import {IChannelMapService} from "../../../services/ChannelMap/ChannelMapService";
import {TYPES} from "../../../services/types";
import {RequestContextGuard} from "../../guards/RequestContextGuard";

export abstract class ChannelAssignmentCommands {
    @lazyInject(TYPES.ChannelMapService) channelMapService: IChannelMapService;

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
    async addConfig(message: CommandMessage): Promise<void> {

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
    async getConfig(message: CommandMessage): Promise<void> {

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
    async setConfig(message: CommandMessage): Promise<void> {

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
    async delConfig(message: CommandMessage): Promise<void> {

    }

}