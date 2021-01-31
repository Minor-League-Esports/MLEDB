import {inject, injectable} from "inversify";
import { TYPES } from "../types";
import {Client} from "@typeit/discord";
import { IChannelMapService } from "../ChannelMap/ChannelMapService";
import { ChannelType } from "../../models/db/Enums/ChannelType";
import {TextChannel, MessageEmbed} from "discord.js";

export interface IDiscordLogService {
    warn(msg: String): Promise<void>
    log(msg: String): Promise<void>
    error(msg: String): Promise<void>
}

@injectable()
export class DiscordLogService implements IDiscordLogService {
    @inject(TYPES.DiscordClient) client: Client;
    @inject(TYPES.ChannelMapService) channelMapService: IChannelMapService;

    async warn(msg: String): Promise<void> {
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        const fallbackChannel: TextChannel = await this.client.channels.fetch(fallbackChannelId) as TextChannel;
        const d = new Date();
        let embed = new MessageEmbed()
            .setColor("YELLOW")
            .setTitle("WARNING")
            .setDescription(msg)
            .setFooter(`${d.toLocaleString("en-US",{timeZone:"America/New_York"})}`);
        await fallbackChannel.send(embed);
        
    }
    async log(msg: String): Promise<void> {
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        const fallbackChannel: TextChannel = await this.client.channels.fetch(fallbackChannelId) as TextChannel;
        console.log(fallbackChannel);
        const d = new Date();
        let embed = new MessageEmbed()
            .setColor("GREY")
            .setDescription(msg)
            .setFooter(`${d.toLocaleString("en-US",{timeZone:"America/New_York"})}`);
        await fallbackChannel.send(embed);
    }
    async error(msg: String): Promise<void> {
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        const fallbackChannel: TextChannel = await this.client.channels.fetch(fallbackChannelId) as TextChannel;
        const d = new Date();
        let embed = new MessageEmbed()
            .setColor("RED")
            .setTitle("ERROR")
            .setDescription(msg)
            .setFooter(`${d.toLocaleString("en-US",{timeZone:"America/New_York"})}`);
        await fallbackChannel.send(embed);
        await fallbackChannel.send('<@&774811862607986698> fix this ^^');
    }
}