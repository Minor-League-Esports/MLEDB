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

    getStreamEventClaimedEmbed(streamEvent: StreamEvent, forPlayers?: boolean): Promise<MessageEmbed>;

    getStreamEventUnclaimedEmbed(streamEvent: StreamEvent): Promise<MessageEmbed>;
}

@injectable()
export class StreamEventEmbedService implements IStreamEventEmbedService {
    @inject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @inject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @inject(TYPES.BrandingService) brandingService: IBrandingService;

    async getStreamEventAvailableEmbed(series: Series): Promise<MessageEmbed> {
        const embed = await this.getStreamEventEmbed(series);

        embed.setTitle(`${Unicode.QUESTION} Series Available ${Unicode.QUESTION}`);
        embed.setDescription(`To claim this match for your stream, please use \`!stream ${series.id}\`.\nThe teams playing the match will be notified immediately that their match is being streamed by you.`);
        embed.addField("Claim ID", series.id, true);

        return embed;
    }

    async getStreamEventClaimedEmbed(streamEvent: StreamEvent, forPlayers = false): Promise<MessageEmbed> {
        const embed = await this.getStreamEventEmbed(streamEvent.series);

        embed.setTitle(`${Unicode.VIDEO_CAMERA} Series Streamed ${Unicode.VIDEO_CAMERA}`);
        embed.setDescription(`This series will be streamed on ${streamEvent.channel}. ${forPlayers ? '\nMake sure you follow the [rules for streamed matches](https://docs.google.com/document/d/19Bm1ZUYn28Txnkgu8Qu3exOWH_6M65VkVez3_VCS7ho/edit).' : ''}`);
        embed.setColor(Colors.TWITCH_PURPLE);
        embed.setThumbnail("https://cdn.mlesports.dev/public/img/Twitch-Icon.png");

        return embed;
    }

    async getStreamEventUnclaimedEmbed(streamEvent: StreamEvent): Promise<MessageEmbed> {
        const embed = await this.getStreamEventEmbed(streamEvent.series);

        embed.setTitle(`${Unicode.REJECT} Series Not Streamed ${Unicode.REJECT}`);
        embed.setDescription(`This series will no longer be streamed on ${streamEvent.channel}.`);

        return embed;
    }

    private async getStreamEventEmbed(series: Series): Promise<MessageEmbed> {
        const embed = await this.des.getEmbed({
            includeColor: true,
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