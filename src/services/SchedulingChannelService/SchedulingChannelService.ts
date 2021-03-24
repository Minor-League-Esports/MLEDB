import { Client } from "@typeit/discord";
import { MessageEmbed, TextChannel } from "discord.js";
import {inject, injectable} from "inversify";
import { Fixture } from "../../models/db/Fixture/Fixture.type";
import { DiscordEmbedService } from "../DiscordEmbedService/DiscordEmbedService";
import { TYPES } from "../types";


export interface ISchedulingChannelService {
    sendInitialPinnedEmbed(fixture: Fixture): Promise<void>;

    updatePinnedEmbed(fixture: Fixture): Promise<void>;

    getPinnedEmbedId(fixture: Fixture): Promise<string>;
}

@injectable()
export class SchedulingChannelService implements ISchedulingChannelService {
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.DiscordEmbedService) des: DiscordEmbedService;

    async sendInitialPinnedEmbed(fixture: Fixture): Promise<void> {
        const fixtureChannel = await this.getFixtureChannel(fixture);

        const embed = await this.des.getGenericEmbed("Scheduling Status", "This embed will update as each series is scheduled.");
        const msg = await fixtureChannel.send(embed);
        await msg.pin();

        await this.updatePinnedEmbed(fixture);
    }

    async updatePinnedEmbed(fixture: Fixture): Promise<void> {
        const fixtureChannel = await this.getFixtureChannel(fixture);
        const pinnedEmbedId = await this.getPinnedEmbedId(fixture);

        const pinnedMessage = await fixtureChannel.messages.cache.get(pinnedEmbedId);
        if (!pinnedMessage) throw new Error(`Couldn't get pinned message in scheduling channel for fixture with id=${fixture.id}`);

        await pinnedMessage.edit("updated");
    }

    async getPinnedEmbedId(fixture: Fixture): Promise<string> {
        const fixtureChannel = await this.getFixtureChannel(fixture);

        const pins = await (await fixtureChannel.messages.fetchPinned());
        const embed = pins.first();
        if (!embed) throw new Error(`Could not find pinned embed in scheduling channel for fixture with id=${fixture.id}`);

        return embed.id;
    }


    async getFixtureChannel(fixture: Fixture): Promise<TextChannel> {
        const fixtureChannel = await this.discordClient.channels.cache.get(fixture.channelId) as TextChannel;
        if (!fixtureChannel) throw new Error(`Could not get scheduling channel for fixture with id=${fixture.id} when sending scheduling pinned embed`);
        return fixtureChannel;
    }
}