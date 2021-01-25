import {inject, injectable} from "inversify";
import {Scrim} from "../../models/internal/Scrim/Scrim";
import {IChannelMapService} from "../ChannelMap/ChannelMapService";
import {ChannelType} from "../../models/db/Enums/ChannelType";
import {TYPES} from "../types";
import {Client, Message, MessageEmbed, TextChannel} from "discord.js";
import {IBrandingService} from "../Branding/BrandingService";
import {modeToString} from "../../models/db/Enums/Mode";
import {IScrimQueueService} from "./ScrimQueueService";

export interface IScrimChannelService { 
    getScrimChannel(): Promise<TextChannel>;

    getReportChannel(): Promise<TextChannel>;

    reactions(): Promise<Array<string>>;

    queueDescription(): Promise<string>;

    queueOptionCurrent(scrim: Scrim): Promise<[string, string]>;

    queueIsFull(): Promise<[string, string]>;

    getInitEmbed(): Promise<MessageEmbed>;

    setupInitEmbed(message: Message): Promise<void>;

    getScrimEmbed(scrim: Scrim): Promise<MessageEmbed>;
}

@injectable()
export class ScrimChannelService implements IScrimChannelService {
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.ChannelMapService) channelMapService: IChannelMapService;
    @inject(TYPES.ScrimQueueService) scrimQueueService: IScrimQueueService;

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

    async reactions(): Promise<Array<string>> { 
        return ["✅", "🚫"];
    }

    async queueDescription(): Promise<string> {
        return `To join this scrim, press ✅.
To leave this scrim, press 🚫.`;
    }

    async queueOptionCurrent(scrim: Scrim): Promise<[string, string]> {
        return ["Current Settings", `Format: ${scrim.scrimType}\nGames: ${scrim.numGames}\nMode: ${modeToString(scrim.mode)}\nPlayers: ${scrim.players.length}`];
    } 

    async queueIsFull(): Promise<[string, string]> { 
        return ["Scrim is full!", "This will disappear when the scrim is underway."];
    }

    async getInitEmbed(): Promise<MessageEmbed> {
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getMLEColors())
            .setThumbnail(await this.brandingService.getMLELogoLink())
            .setDescription("Initializing, please wait...");
        return embed;
    }

    async setupInitEmbed(message: Message): Promise<void> {
        for (const reaction of await this.reactions()) {
            await message.react(reaction);
        }
        return;
    }

    async getScrimEmbed(scrim: Scrim): Promise<MessageEmbed> { 
        const embed = new MessageEmbed()
            .setColor(await this.brandingService.getColorByLeague(scrim.author.league))
            .setThumbnail(await this.brandingService.getLeagueBadge(scrim.author.league))
            .setDescription(await this.queueDescription())
            .addField(...(await this.queueOptionCurrent(scrim)))
            .setFooter(await this.brandingService.getRandomFooter());
        
        if (await this.scrimQueueService.isFull(scrim)) { 
            embed.addField(...(await this.queueIsFull()));
        }
        
        return embed;
    }
}