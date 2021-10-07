import {inject, injectable} from "inversify";
import {IChannelMapService} from "../ChannelMap/ChannelMapService";
import {ChannelType} from "../../models/db/Enums/ChannelType";
import {TYPES} from "../types";
import {Client, TextChannel} from "discord.js";
import {League} from "../../models/db/Enums/League";
import {ILogService} from "../Log/LogService";

export interface IScrimChannelService {

    /**
     * Try to get the league channel, and get the default if it fails.
     * If default fails, we want the error to surface because that's bad.
     */
    getScrimChannel(league: League): Promise<TextChannel>;

    /**
     * Try to get the pending channel, and throw an error otherwise.
     */
    getPendingChannel(league: League): Promise<TextChannel>;
}

@injectable()
export class ScrimChannelService implements IScrimChannelService {
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.LogService) ls: ILogService;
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

    private async getDefaultScrimChannel(): Promise<TextChannel> {
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        const scrimChannelId = await this.channelMapService.getChannelIdByType(this.leagueToScrimChannel[League.UNKNOWN]);
        if (scrimChannelId === fallbackChannelId) {
            throw new Error("Missing Scrim Channel Error: Unable to identify CASUAL scrim channel.");
        }
        else {
            const channel = await this.discordClient.channels.fetch(scrimChannelId) as TextChannel | undefined;
            if (!channel) {
                throw new Error("Missing Scrim Channel Error: Unable to fetch CASUAL scrim channel.");
            }
            if (channel.type !== "text") {
                throw new Error("Scrim Channel Type Error: CASUAL scrim channel is not of type TEXT.");
            }
            return channel;
        }
    }

    private async getLeagueScrimChannel(league: League): Promise<TextChannel> {
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        const scrimChannelId = await this.channelMapService.getChannelIdByType(this.leagueToScrimChannel[league]);
        if (scrimChannelId === fallbackChannelId) {
            throw new Error(`Missing Scrim Channel Error: Unable to identify ${league} scrim channel.`);
        }
        else {
            const channel = await this.discordClient.channels.fetch(scrimChannelId) as TextChannel | undefined;
            if (!channel) {
                throw new Error(`Missing Scrim Channel Error: Unable to fetch ${league} scrim channel.`);
            }
            if (channel.type !== "text") {
                throw new Error(`Scrim Channel Type Error: ${league} scrim channel is not of type TEXT.`);
            }
            return channel;
        }
    }

    private async getLeaguePendingChannel(league: League): Promise<TextChannel> {
        if (league === League.UNKNOWN) {
            throw new Error("getLeagueReportchannel Error: Cannot get League.UNKNOWN report channel.");
        }

        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        const scrimChannelId = await this.channelMapService.getChannelIdByType(this.leagueToReportChannel[league]);
        if (scrimChannelId === fallbackChannelId) {
            throw new Error(`Missing Scrim Channel Error: Unable to identify ${league} scrim channel.`);
        }
        else {
            const channel = await this.discordClient.channels.fetch(scrimChannelId) as TextChannel | undefined;
            if (!channel) {
                throw new Error(`Missing Scrim Channel Error: Unable to fetch ${league} scrim channel.`);
            }
            if (channel.type !== "text") {
                throw new Error(`Scrim Channel Type Error: ${league} scrim channel is not of type TEXT.`);
            }
            return channel;
        }
    }

    async getScrimChannel(league: League): Promise<TextChannel> {
        try {
            return await this.getLeagueScrimChannel(league);
        }
        catch (e) {
            if (!(e instanceof Error)) throw e;
            await this.ls.reportException(e, "getScrimChannel");
            return await this.getDefaultScrimChannel();
        }
    }

    async getPendingChannel(league: League): Promise<TextChannel> {
        return await this.getLeaguePendingChannel(league);
    }
}