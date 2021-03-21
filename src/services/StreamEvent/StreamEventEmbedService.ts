import { Guild, MessageEmbed } from "discord.js";
import { inject, injectable } from "inversify";
import moment from "moment";
import { Unicode } from "../../models/db/Enums/Unicode";
import { Series } from "../../models/db/Series/Series.type";
import { StreamEvent } from "../../models/db/StreamEvent/StreamEvent.type";
import { KnownServers } from "../../models/internal/KnownServers";
import { Colors, IBrandingService } from "../Branding/BrandingService";
import { IDiscordEmbedService } from "../DiscordEmbedService/DiscordEmbedService";
import { IDiscordHelperService } from "../DiscordHelper/DiscordHelperService";
import { lazyInject } from "../inversify.config";
import { TYPES } from "../types";

export interface IStreamEventEmbedService {
    getStreamEventAvailableEmbed(series: Series): Promise<MessageEmbed>;

    getStreamEventClaimedEmbed(streamEvent: StreamEvent): Promise<MessageEmbed>;
}

@injectable()
export class StreamEventEmbedService implements IStreamEventEmbedService {
    @inject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @inject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @inject(TYPES.BrandingService) brandingService: IBrandingService;

    async getStreamEventAvailableEmbed(series: Series): Promise<MessageEmbed> {
        const embed = await this.getStreamEventEmbed(series);

        embed.setTitle(`${Unicode.VIDEO_CAMERA} New Match Available for Streaming ${Unicode.VIDEO_CAMERA}`);
        embed.setDescription(`To claim this match for your stream, please use \`!stream ${series.id}\`.\nThe teams playing the match will be notified immediately that their match is being streamed by you.`);
        embed.setColor(Colors.GREEN);
        embed.addField("Claim ID", series.id, true);

        return embed;
    }

    async getStreamEventClaimedEmbed(streamEvent: StreamEvent): Promise<MessageEmbed> {
        const embed = await this.getStreamEventEmbed(streamEvent.series);

        embed.setTitle("Series Claimed");
        embed.setDescription(`This series will be streamed on ${streamEvent.channel}`);
        embed.setColor(Colors.TWITCH_PURPLE);
        embed.setThumbnail("https://cdn.mlesports.dev/public/img/Twitch-Icon.png");

        return embed;
    }

    private async getStreamEventEmbed(series: Series): Promise<MessageEmbed> {
        const embed = await this.des.getEmbed({
            includeTimestamp: true,
            includeFooter: true,
            includeLogo: true
        });
        
        if (!series.scheduled_time) throw new Error(`When trying to send streamEvent embed, series with id=${series.id} has no scheduled time (${series.scheduled_time})`);
        if (!series.fixture) throw new Error();
        
        const homeRole = await this.dhs.getTeamRole(series.fixture?.home);
        const awayRole = await this.dhs.getTeamRole(series.fixture?.away);

        embed
            .addField("Match", series.fixture?.match.matchNumber, true)
            .addField("League", await this.brandingService.toProperCase(series.league), true)
            .addField("Gamemode", await this.brandingService.toProperCase(series.mode), true)
            .addField("Home", homeRole, true)
            .addField("Away", awayRole, true)
            .addField(Unicode.ZERO_WIDTH_SPACE, Unicode.ZERO_WIDTH_SPACE, true)
            .addField("Series Time", await this.brandingService.getDateTimeString(series.scheduled_time), true);

        return embed;
    }
}