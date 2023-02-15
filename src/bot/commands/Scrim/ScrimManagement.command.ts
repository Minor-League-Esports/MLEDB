import {Command, Guard, Infos, CommandMessage} from "@typeit/discord";
import {Chrono} from "chrono-node";
import { MessageEmbed } from "discord.js";
import {injectable} from "inversify";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";
import {IDiscordHelperService} from "../../../services/DiscordHelper/DiscordHelperService";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerAccountService} from "../../../services/Player/PlayerAccountService";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {IReplayFileService} from "../../../services/ReplayFile/ReplayFileService";
import {IScrimEmbedService} from "../../../services/Scrim/ScrimEmbedService";
import {IScrimInternalService} from "../../../services/Scrim/ScrimInternalService";
import {IScrimManagerService} from "../../../services/Scrim/ScrimManagerService";
import {IScrimStateService} from "../../../services/Scrim/ScrimStateService";
import {TYPES} from "../../../services/types";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {MLECommand} from "../../helpers/MLECommand";

@injectable()
export abstract class QueueInfoCommand {
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.PlayerService) ps: IPlayerService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.PlayerAccountService) pas: IPlayerAccountService;
    @lazyInject(TYPES.ReplayFileService) rfs: IReplayFileService;
    @lazyInject(TYPES.Chrono) chrono: Chrono;

    @Command("qinfo :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Get information about the queue a player is in.",
        documentation: {
            verboseDescription: "Get information about the queue a player is in. If passing a discord Id, please prefix it with any random non-number because numbers are weird."
        }
    })
    @MLECommand()
    async queueInfo(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("qReset :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Purge a specific scrim, by pinged user.",
    })
    @MLECommand()
    async queueReset(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("qToggle")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Toggle the ability to create new scrims.",
    })
    @MLECommand()
    async queueToggle(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("qToggleBestOf")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Toggle the ability to create competitive Best Of scrims.",
    })
    @MLECommand()
    async queueToggleBestOf(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("qBan :mention :length :reason")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Ban a player from scrimming for a specified amount of time, in minutes.",
        args: {
            mention: "A Player Disord ID, MLEID, Name, or ping.",
            length: "The number of minutes to ban the player. [optional]",
            reason: "The reason for the ban. Defaults to `\"Banned from queuing by a developer or League Operations member, no reason provided.\"`"
        }
    })
    @MLECommand()
    async queueBan(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("qUnban :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Revoke a player's queue ban.",
    })
    @MLECommand()
    async queueUnban(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("setScrimPointsMultiplier :mult :until")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Set a scrim points multipler until the provided date.",
        documentation: {
            args: {
                mult: "Multiplied by the base scrim points of a scrim, prior to repeated player penalties.",
                until: "How long until the multiplier expires. Can be a natural language date."
            }
        }
    })
    @MLECommand()
    async setScrimPointsMultiplier(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("clearScrimPointsMultiplier")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Clear the current scrim points multiplier."
    })
    @MLECommand()
    async clearScrimPointsMultiplier(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("getScrimPointsMultiplier")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Get the current scrim points multiplier."
    })
    @MLECommand()
    async getScrimPointsMultiplier(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("qWipeAllBans")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Remove all scrim bans by clearing redis of all related keys. Does not delete ban counts.",
    })
    @MLECommand()
    async queueWipeAllBans(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("qGetBanCount :mention")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Get how many times a player has been banned from queue.",
    })
    @MLECommand()
    async queueGetBanCount(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }

    @Command("qSetBanCount :mention :count")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Set how many times a player has been banned from queue.",
    })
    @MLECommand()
    async queueSetBanCount(command: CommandMessage): Promise<void> {
        const embed = new MessageEmbed()
            .setTitle("Command Disabled")
            .setURL("https://app.sprocket.gg/")
            .setThumbnail("https://cdn.discordapp.com/attachments/822338110494081024/1003654983452987493/Yellow_-_Square2x.png")
            .setColor(0xfebe2a)
            .addField("This command no longer functions.","\u200B");
        await command.reply(embed);
    }
}
