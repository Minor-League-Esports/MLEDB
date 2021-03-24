import { Client } from "@typeit/discord";
import { MessageEmbed, TextChannel } from "discord.js";
import {inject, injectable} from "inversify";
import moment from "moment";
import { League } from "../../models/db/Enums/League";
import { Mode } from "../../models/db/Enums/Mode";
import { Unicode } from "../../models/db/Enums/Unicode";
import { Fixture } from "../../models/db/Fixture/Fixture.type";
import { LeagueEmoji } from "../../models/internal/Emojis";
import { IBrandingService } from "../Branding/BrandingService";
import { IDiscordEmbedService } from "../DiscordEmbedService/DiscordEmbedService";
import { IDiscordHelperService } from "../DiscordHelper/DiscordHelperService";
import { TYPES } from "../types";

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

    async sendInitialPinnedEmbed(fixture: Fixture): Promise<void> {
        const fixtureChannel = await this.getFixtureChannel(fixture);

        const embed = await this.createPinnedEmbed(fixture);
        const msg = await fixtureChannel.send(embed);
        await msg.pin();

        await this.updatePinnedEmbed(fixture);
    }

    async updatePinnedEmbed(fixture: Fixture): Promise<void> {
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

        embed.addField("Resources",
            `Team Colors: [mlesports.gg/colors](https://mlesports.gg/colors)
             Team Profile Pictures: [mlesports.gg/player-pfps](https://mlesports.gg/player-pfps)`
        )
        
        embed.addField("Match #", `Match ${fixture.match.matchNumber}`, true);
        embed.addField("Home", await this.dhs.getTeamRole(fixture.home), true);
        embed.addField("Away", await this.dhs.getTeamRole(fixture.away), true);
        
        const to = moment(fixture.match.to).subtract(1, "minutes");
        embed.addField(`From`, await this.brandingService.getDateTimeString(fixture.match.from), true);
        embed.addField(`To`, await this.brandingService.getDateTimeString(to.toDate()), true);

        // embed.addField(Unicode.ZERO_WIDTH_SPACE, "───────────────────────────────────────");

        const series = await fixture.series.getItems();

        const doublesTimes = {
            [League.FOUNDATION]: '',
            [League.ACADEMY   ]: '',
            [League.CHAMPION  ]: '',
            [League.MASTER    ]: '',
            [League.PREMIER   ]: '',
        };
        for (const s of series.filter(s => s.mode === Mode.DOUBLES)) {
            if (s.league === League.UNKNOWN) continue;
            if (s.scheduled_time) doublesTimes[s.league] = await this.brandingService.getDateTimeString(s.scheduled_time);
        }
        console.log(doublesTimes);
        embed.addField("Doubles", 
            `${LeagueEmoji.FOUNDATION} ${doublesTimes[League.FOUNDATION]}
             ${LeagueEmoji.ACADEMY   } ${doublesTimes[League.ACADEMY   ]}
             ${LeagueEmoji.CHAMPION  } ${doublesTimes[League.CHAMPION  ]}
             ${LeagueEmoji.MASTER    } ${doublesTimes[League.MASTER    ]}
             ${LeagueEmoji.PREMIER   } ${doublesTimes[League.PREMIER   ]}`
        );

        const standardTimes = {
            [League.FOUNDATION]: '',
            [League.ACADEMY   ]: '',
            [League.CHAMPION  ]: '',
            [League.MASTER    ]: '',
            [League.PREMIER   ]: '',
        };
        for (const s of series.filter(s => s.mode === Mode.STANDARD)) {
            if (s.league === League.UNKNOWN) continue;
            if (s.scheduled_time) standardTimes[s.league] = await this.brandingService.getDateTimeString(s.scheduled_time);
        }
        embed.addField("Standard", 
            `${LeagueEmoji.FOUNDATION} ${standardTimes[League.FOUNDATION]}
             ${LeagueEmoji.ACADEMY   } ${standardTimes[League.ACADEMY   ]}
             ${LeagueEmoji.CHAMPION  } ${standardTimes[League.CHAMPION  ]}
             ${LeagueEmoji.MASTER    } ${standardTimes[League.MASTER    ]}
             ${LeagueEmoji.PREMIER   } ${standardTimes[League.PREMIER   ]}`
        );

        // embed.addField(Unicode.ZERO_WIDTH_SPACE, "───────────────────────────────────────");

        embed.addField("Important Notes", 
            `- *Both teams are required to save and submit replays for all series!*
             - Submit replays for this series using the \`TODO\` command in this channel.
             - If a match is being played on stream, be sure to follow the rules in the [broadcast rulebook](https://mlesports.gg/broadcast-rule-book//).`
        );

        return embed;
    }

    async getFixtureChannel(fixture: Fixture): Promise<TextChannel> {
        const fixtureChannel = await this.discordClient.channels.cache.get(fixture.channelId) as TextChannel;
        if (!fixtureChannel) throw new Error(`Could not get scheduling channel for fixture with id=${fixture.id} when sending scheduling pinned embed`);
        return fixtureChannel;
    }
}