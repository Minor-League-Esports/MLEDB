import { inject, injectable } from "inversify";
import { Scrim } from "../../models/internal/Scrim/Scrim";
import { IChannelMapService } from "../ChannelMap/ChannelMapService";
import { ChannelType } from "../../models/db/Enums/ChannelType";
import { TYPES } from "../types";
import { Client, Message, MessageEmbed, TextChannel } from "discord.js";
import { IBrandingService } from "../Branding/BrandingService";

export interface IScrimChannelService { 
    reactions(): Promise<Array<string>>;

    getScrimEmbed(scrim: Scrim): Promise<MessageEmbed>;

    post(scrim: Scrim): Promise<Message | undefined>;

    setupPost(message: Message): Promise<void>;
}

@injectable()
export class ScrimChannelService implements IScrimChannelService {
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.ChannelMapService) channelMapService: IChannelMapService;

    async reactions(): Promise<Array<string>> { 
        return ["✅"];
    }

    async getScrimEmbed(scrim: Scrim): Promise<MessageEmbed> { 
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getMLEColors())
            .setThumbnail(await this.brandingService.getMLELogoLink())
            .setTitle(`Scrim by ${scrim.author.name}`)
            .setFooter(await this.brandingService.getRandomFooter());
        return embed;
    }

    async post(scrim: Scrim): Promise<Message | undefined> {
        const channelID = await this.channelMapService.getChannelIdByType(ChannelType.SCRIM_UPDATES);
        const channel = this.discordClient.channels.cache.get(channelID) as TextChannel | undefined;
        if (!channel) { return; }
        if (channel.type !== "text") { return; }

        const message = await channel.send(await this.getScrimEmbed(scrim));
        return message;
    }

    async setupPost(message: Message): Promise<void> { 
        for (const reaction of await this.reactions()) { await message.react(reaction); }
        return;
    }
}