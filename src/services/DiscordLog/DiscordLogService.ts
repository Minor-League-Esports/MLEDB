import {inject, injectable} from "inversify";
import { TYPES } from "../types";
import {Client} from "@typeit/discord";
import { IChannelMapService } from "../ChannelMap/ChannelMapService";
import { ChannelType } from "../../models/db/Enums/ChannelType";
import {TextChannel, MessageEmbed} from "discord.js";

export interface IDiscordLogService {
    warn(msg: String, title?: String): Promise<void>
    log(msg: String, title?: String): Promise<void>
    error(msg: String, title?: String): Promise<void>
}

@injectable()
export class DiscordLogService implements IDiscordLogService {
    @inject(TYPES.DiscordClient) client: Client;
    @inject(TYPES.ChannelMapService) channelMapService: IChannelMapService;

    
    async log(msg: String, title = ""): Promise<void> {
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        const fallbackChannel: TextChannel = await this.client.channels.fetch(fallbackChannelId) as TextChannel;
        // Using old embed format to get around child process version differences.
        await fallbackChannel.send({embed: {
            color: "GREY",
            title: `${title}`,
            description: `${msg}`,
            timestamp: new Date() // new Date() creates a new object with the current date and time
        }});
    }

    async warn(msg: String, title = "WARNING"): Promise<void> {
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        const fallbackChannel: TextChannel = await this.client.channels.fetch(fallbackChannelId) as TextChannel;
        await fallbackChannel.send({embed: {
            color: "YELLOW",
            title: `${title}`,
            description: `${msg}`,
            timestamp: new Date()
        }});
    }

    async error(msg: String, title = "ERROR"): Promise<void> {
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        const fallbackChannel: TextChannel = await this.client.channels.fetch(fallbackChannelId) as TextChannel;
        await fallbackChannel.send({embed: {
            color: "RED",
            title: `${title}`,
            description: `${msg}`,
            timestamp: new Date()
        }});
        await fallbackChannel.send('<@&774811862607986698> fix this ^^');
    }
}