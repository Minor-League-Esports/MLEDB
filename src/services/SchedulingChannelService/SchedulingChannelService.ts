import { Client } from "@typeit/discord";
import { TextChannel } from "discord.js";
import {inject, injectable} from "inversify";
import { Fixture } from "../../models/db/Fixture/Fixture.type";
import { DiscordEmbedService } from "../DiscordEmbedService/DiscordEmbedService";
import { TYPES } from "../types";


export interface ISchedulingChannelService {
    sendInitialPinnedEmbed(fixture: Fixture): Promise<void>;

    updatePinnedEmbed(fixture: Fixture): Promise<void>;
}

@injectable()
export class SchedulingChannelService implements ISchedulingChannelService {
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.DiscordEmbedService) des: DiscordEmbedService;

    async sendInitialPinnedEmbed(fixture: Fixture): Promise<void> {
        const fixtureChannel = await this.discordClient.channels.cache.get(fixture.channelId) as TextChannel;
        if (!fixtureChannel) throw new Error(`Could not get scheduling channel for fixture with id=${fixture.id} when sending scheduling pinned embed`);

        const embed = await this.des.getGenericEmbed("Scheduling Status", "This embed will update as each series is scheduled.");
        const msg = await fixtureChannel.send(embed);
        await msg.pin();
    }

    async updatePinnedEmbed(fixture: Fixture): Promise<void> {
        return;
    }
}