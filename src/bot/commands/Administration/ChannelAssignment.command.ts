import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { MLECommand } from "../../helpers/MLECommand";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { ChannelType } from "../../../models/db/Enums/ChannelType";
import { lazyInject } from "../../../services/inversify.config";
import { IChannelMapService } from "../../../services/ChannelMap/ChannelMapService";
import { TYPES } from "../../../services/types";
import { Channel, DMChannel, TextChannel } from "discord.js";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { ILogService } from "../../../services/Log/LogService";

export abstract class ChannelAssignmentCommands {
    @lazyInject(TYPES.ChannelMapService) channelMapService: IChannelMapService;
    @lazyInject(TYPES.LogService) ls: ILogService;

    @Command("assignChannel :channelMention :channelType")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Assign a channel type to a discord channel",
        documentation: {
            verboseDescription: `Assign a channel type to a discord channel (${Object.keys(ChannelType).join(", ")})`,
            args: {
                channelMention: "The channel to set the type on; use '#channel-name' when typing the channel",
                channelType:
                    "The channel type for the specified channel as a number (Soviet prefers magic numbers compared to more useful parsing)",
            },
        },
    })
    @MLECommand()
    async assignChannel(message: CommandMessage): Promise<void> {
        // Do some fucky null-coalesence stuff to treat missing and misformatted answer the same
        const mentionMatch: RegExpMatchArray = (message.args["channelMention"] ?? "").match(/^<#([\d]+)>$/);
        if (!(mentionMatch && mentionMatch.length)) {
            await message.reply("Please mention the channel you want to use!");
            await this.ls.log(message.args["channelMention"]);
            return;
        }
        const channelId = mentionMatch[1];

        const channelType: ChannelType = parseInt(message.args["channelType"] || "0");
        if (channelType < 2) {
            // Ping soviet and make fun of the developer because Soviet decided that magic numbers are fine
            await message.reply(
                "You should probably ask <@112140878637707264>, until you figure out what you're doing <3"
            );
        }

        await this.channelMapService.createChannelMap(channelId, channelType);

        await message.reply(`OK, ${message.args["channelMention"]} is now designated as a ${channelType.toString()}`);
    }

    @Command("getChannelType :channelMention")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Get the channel type for a channel",
        documentation: {
            verboseDescription: "Get the channel type for a channel",
            args: {
                channelMention: "The channel to get the type from; use '#channel-name' when typing the channel",
            },
        },
    })
    @MLECommand()
    async getChannelType(message: CommandMessage): Promise<void> {
        const mentionMatch: RegExpMatchArray = (message.args["channelMention"] ?? "").match(/^<#([\d]+)>$/);
        let channelId = message.channel.id;
        let channelName = "";
        let channel: Channel;
        if (mentionMatch && mentionMatch[1]) {
            channelId = mentionMatch[1];
            // Nullcheck first
            const _channel = message.client.channels.resolve(channelId);
            if (_channel === null) throw new Error("Channel not found!");
            else channel = _channel;
        } else {
            channel = message.channel;
        }
        let types: ChannelType[] = await this.channelMapService.getChannelTypesById(channelId);
        if (message.channel instanceof TextChannel) {
            channelName = `**#${(channel as TextChannel).name}**`;
        } else if (channel instanceof DMChannel) {
            channelName = "**Our DM Channel**";
            types = [ChannelType.DIRECT_MESSAGE];
        }

        // Type conversion is safe because we check instanceof
        if (types.length) await message.reply(`${channelName} has types:\n${types.map(ct => `\`${ct}\``).join("\n")}`);
        else await message.reply(`${channelName} has no types!`);
    }

    @Command("clearChannelType :channelType")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.ADMIN))
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Remove the channel type from a channel",
        documentation: {
            verboseDescription: "Remove the channel type from a channel",
            args: {
                channelMention: "The channel to remove the type from; use '#channel-name' when typing the channel",
            },
        },
    })
    @MLECommand()
    async unassignChannel(message: CommandMessage): Promise<void> {
        const channelType: ChannelType = parseInt(message.args["channelType"] || "0");
        if (channelType < 2) {
            // Ping soviet and make fun of the developer because Soviet decided that magic numbers are fine
            await message.reply(
                "You should probably ask <@112140878637707264>, until you figure out what you're doing <3"
            );
        }

        await this.channelMapService.deleteChannelMapByType(channelType);

        await message.reply(`ChannelType ${channelType} has been cleared and can now be assigned to a new channel.`);
    }
}
