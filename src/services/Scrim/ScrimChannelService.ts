import {inject, injectable} from "inversify";
import {IChannelMapService} from "../ChannelMap/ChannelMapService";
import {ChannelType} from "../../models/db/Enums/ChannelType";
import {TYPES} from "../types";
import {Client, TextChannel} from "discord.js";
import {IBrandingService} from "../Branding/BrandingService";
import {IScrimManagerService} from "./ScrimManagerService";

export interface IScrimChannelService { 
    getScrimChannel(): Promise<TextChannel>;

    getReportChannel(): Promise<TextChannel>;
}

@injectable()
export class ScrimChannelService implements IScrimChannelService {
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.ChannelMapService) channelMapService: IChannelMapService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;

    async getScrimChannel(): Promise<TextChannel> { 
        const channelID = await this.channelMapService.getChannelIdByType(ChannelType.SCRIM_UPDATES);
        const channel = this.discordClient.channels.cache.get(channelID) as TextChannel | undefined;
        if (!channel) { throw new Error("Scrim channel not found."); }
        if (channel.type !== "text") {throw new Error("Scrim channel is not of type TEXT.");}
        return channel;
    }

    async getReportChannel(): Promise<TextChannel> {
        const channelID = await this.channelMapService.getChannelIdByType(ChannelType.SCRIM_REPORTS);
        const channel = this.discordClient.channels.cache.get(channelID) as TextChannel | undefined;
        if (!channel) {throw new Error("Report channel not found.");}
        if (channel.type !== "text") {throw new Error("Report channel is not of type TEXT.");}
        return channel;
    }
}