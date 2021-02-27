import {inject, injectable} from "inversify";
import {IChannelMapService} from "../ChannelMap/ChannelMapService";
import {ChannelType} from "../../models/db/Enums/ChannelType";
import {TYPES} from "../types";
import {Client, TextChannel} from "discord.js";
import {League} from "../../models/db/Enums/League";

export interface IScrimChannelService {
    /**
     * Get the mapped scrim channel.
     */
    getScrimChannel(league: League): Promise<TextChannel>;

    /**
     * Get the mapped replay collection channel.
     */
    getPendingChannel(league: League): Promise<TextChannel>;
}

@injectable()
export class ScrimChannelService implements IScrimChannelService {
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.ChannelMapService) channelMapService: IChannelMapService;

    leagueToScrimChannel = {
        [League.UNKNOWN]: ChannelType.OPEN_SCRIMS_DEFAULT,
        [League.FOUNDATION]: ChannelType.OPEN_SCRIMS_FOUNDATION,
        [League.ACADEMY]: ChannelType.OPEN_SCRIMS_ACADEMY,
        [League.CHAMPION]: ChannelType.OPEN_SCRIMS_CHAMPION,
        [League.MASTER]: ChannelType.OPEN_SCRIMS_MASTER,
        [League.PREMIER]: ChannelType.OPEN_SCRIMS_PREMIER
    };

    leagueToReportChannel = {
        [League.FOUNDATION]: ChannelType.PENDING_SCRIMS_FOUNDATION,
        [League.ACADEMY]: ChannelType.PENDING_SCRIMS_ACADEMY,
        [League.CHAMPION]: ChannelType.PENDING_SCRIMS_CHAMPION,
        [League.MASTER]: ChannelType.PENDING_SCRIMS_MASTER,
        [League.PREMIER]: ChannelType.PENDING_SCRIMS_PREMIER
    };

    async getScrimChannel(league: League): Promise<TextChannel> {
        const channelID = await this.channelMapService.getChannelIdByType(this.leagueToScrimChannel[league]);
        const channel = this.discordClient.channels.cache.get(channelID) as TextChannel | undefined;
        if (!channel) {
            throw new Error("Scrim channel not found.");
        }
        if (channel.type !== "text") {
            throw new Error("Scrim channel is not of type TEXT.");
        }
        return channel;
    }

    async getPendingChannel(league: League): Promise<TextChannel> {
        const channelID = await this.channelMapService.getChannelIdByType(this.leagueToScrimChannel[league]);
        const channel = this.discordClient.channels.cache.get(channelID) as TextChannel | undefined;
        if (!channel) {
            throw new Error("Report channel not found.");
        }
        if (channel.type !== "text") {
            throw new Error("Report channel is not of type TEXT.");
        }
        return channel;
    }
}