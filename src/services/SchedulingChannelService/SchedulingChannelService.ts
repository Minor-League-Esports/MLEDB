import { wrap } from "@mikro-orm/core";
import { Client } from "@typeit/discord";
import { MessageEmbed, TextChannel } from "discord.js";
import {inject, injectable} from "inversify";
import moment from "moment";
import { League, LeagueOrdinals } from "../../models/db/Enums/League";
import { Mode } from "../../models/db/Enums/Mode";
import { Unicode } from "../../models/db/Enums/Unicode";
import { Fixture } from "../../models/db/Fixture/Fixture.type";
import { IBrandingService } from "../Branding/BrandingService";
import { IDiscordEmbedService } from "../DiscordEmbedService/DiscordEmbedService";
import { IDiscordHelperService } from "../DiscordHelper/DiscordHelperService";
import { TYPES } from "../types";
import {BotPrefixes} from "../../models/db/Enums/BotPrefixes";
import { ISeriesService } from "../Series/SeriesService";

export interface ISchedulingChannelService {
    sendInitialPinnedEmbed(fixture: Fixture): Promise<void>;

    updatePinnedEmbed(fixture: Fixture): Promise<void>;

    getPinnedEmbedId(fixture: Fixture): Promise<string>;
}

@injectable()
export class SchedulingChannelService implements ISchedulingChannelService {
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @inject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.SeriesService) seriesService: ISeriesService;

    async sendInitialPinnedEmbed(fixture: Fixture): Promise<void> {
        const fixtureChannel = await this.getFixtureChannel(fixture);

        const embed = await this.createPinnedEmbed(fixture);
        const msg = await fixtureChannel.send(embed);
        await msg.pin();

        await this.updatePinnedEmbed(fixture);
    }

    
    async updatePinnedEmbed(fixture: Fixture): Promise<void> {
        await fixture.series.init();
        
        const fixtureChannel = await this.getFixtureChannel(fixture);
        const pinnedEmbedId = await this.getPinnedEmbedId(fixture);

        const pinnedMessage = await fixtureChannel.messages.cache.get(pinnedEmbedId);
        if (!pinnedMessage) throw new Error(`Couldn't get pinned message in scheduling channel for fixture with id=${fixture.id}`);

        const embed = await this.createPinnedEmbed(fixture);
        await pinnedMessage.edit(embed);
    }

    async getPinnedEmbedId(fixture: Fixture): Promise<string> {
        const fixtureChannel = await this.getFixtureChannel(fixture);

        const pins = await fixtureChannel.messages.fetchPinned();
        const msg = pins.first();
        if (!msg) throw new Error(`Could not find pinned message in scheduling channel for fixture with id=${fixture.id}`);

        return msg.id;
    }

    async createPinnedEmbed(fixture: Fixture): Promise<MessageEmbed> {
        const embed = await this.des.getGenericEmbed("Scheduling Status");

        embed.addField(
            "Resources",
            `Team Colors: [mlesports.gg/colors](https://mlesports.gg/colors)
             Team Profile Pictures: [mlesports.gg/player-pfps](https://mlesports.gg/player-pfps)`
        );
        
        embed.addField("Match #", `Match ${fixture.match.matchNumber}`, true);
        embed.addField("Home", await this.dhs.getTeamRole(fixture.home), true);
        embed.addField("Away", await this.dhs.getTeamRole(fixture.away), true);
        
        const to = moment(fixture.match.to).subtract(1, "minutes");
        embed.addField("From", `${Unicode.CLOCK_1} ${await this.brandingService.getDateTimeString(fixture.match.from)}`, true);
        embed.addField("To", `${Unicode.CLOCK_11} ${await this.brandingService.getDateTimeString(to.toDate())}`, true);

        const doublesSchedule = await this.fixtureSeriesToModeSchedule(fixture, Mode.DOUBLES);
        embed.addField("Doubles", doublesSchedule);

        const standardSchedule = await this.fixtureSeriesToModeSchedule(fixture, Mode.STANDARD);
        embed.addField("Standard", standardSchedule);

        embed.addField(
            "Important Notes", 
            `- *Both teams are required to save and submit replays for __all series__!*
             - Submit replays for this series using the \`${BotPrefixes.EMILIA}submit [league] [mode]\` command in this channel.
             - If a series is being played on stream, be sure to follow the rules in the [broadcast rulebook](https://mlesports.gg/broadcast-rule-book//).
             - Have Fun!`
        );

        return embed;
    }

    async fixtureSeriesToModeSchedule(fixture: Fixture, mode: Mode): Promise<string> {
        const schedule: string[] = [];

        const i = await fixture.series.init();
        const series = i.getItems().filter(s => s.mode === mode);
        const sortedSeries = series.sort((s1, s2) => LeagueOrdinals.indexOf(s2.league) - LeagueOrdinals.indexOf(s1.league));
        for (const s of sortedSeries) {
            
            if (s.league === League.UNKNOWN) continue;
            
            const scheduledTime = await this.seriesService.getScheduledTime(s);
            console.log(`${fixture.match.matchNumber}-${fixture.home.name}-${fixture.away.name}\t${s.id}\t${scheduledTime}`);
            let schedAndStream = "";
            if (scheduledTime) {
                if (!s.stream_event) {
                    schedAndStream = await this.brandingService.getDateTimeString(scheduledTime);
                } else {
                    const se = await wrap(s.stream_event).init();
                    schedAndStream = `** ${await this.brandingService.getDateTimeString(scheduledTime)}  [[STREAMED](${se.channel})]**`;
                }
            }

            schedule.push(`${await this.brandingService.toLeagueEmoji(s.league)} ${schedAndStream}`);
        }
        
        return schedule.join("\n");
    }

    async getFixtureChannel(fixture: Fixture): Promise<TextChannel> {
        const fixtureChannel = await this.discordClient.channels.cache.get(fixture.channelId) as TextChannel;
        if (!fixtureChannel) throw new Error(`Could not get scheduling channel for fixture with id=${fixture.id} when sending scheduling pinned embed`);
        return fixtureChannel;
    }
}