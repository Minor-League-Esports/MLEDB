import {inject, injectable} from "inversify";
import {TYPES } from "../types";
import {Client} from "@typeit/discord";
import {IChannelMapService} from "../ChannelMap/ChannelMapService";
import {ChannelType} from "../../models/db/Enums/ChannelType";
import {TextChannel} from "discord.js";

export interface IDiscordLogService {
    warn(msg: string, title?: string, url?: string): Promise<void>;

    log(msg: string, title?: string, url?: string): Promise<void>;

    error(msg: string, title?: string, url?: string): Promise<void>;

    reportException(e: Error, title: string): Promise<void>;

    debug(msg: string, title?: string, url?: string): Promise<void>;

    getLogChannel(): Promise<TextChannel>;
}

@injectable()
export class DiscordLogService implements IDiscordLogService {
    @inject(TYPES.DiscordClient) client: Client;
    @inject(TYPES.ChannelMapService) channelMapService: IChannelMapService;

    _debug: boolean = process.env.DEBUG === "true";

    private console(type: "LOG" | "WARN" | "DEBUG" | "ERROR", msg: string, title = "", date = new Date()): void {
        const prefix = `[DLS | ${type}]`;
        console.log(`${prefix} ${date.toUTCString()} ${title} \n${msg.slice()}`.replace(/\r?\n/g, `\n${prefix} `));
    }

    async log(msg: string, title = "", url?: string): Promise<void> {
        const date = new Date();
        this.console("LOG", msg, title, date);

        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        const fallbackChannel: TextChannel = await this.client.channels.fetch(fallbackChannelId) as TextChannel;
        // Using old embed format to get around child process version differences.
        const embed = {
            color: "GREY",
            title: `${title.substring(0, 256)}`,
            description: `${url ? `[Message](${url})` : ""}\n\`\`\`${msg.substring(0, 2000)}\`\`\``,
            timestamp: date
        };
        fallbackChannel.send({embed});
    }

    async warn(msg: string, title = "WARNING", url?: string): Promise<void> {
        const date = new Date();
        this.console("WARN", msg, title, date);

        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        const fallbackChannel: TextChannel = await this.client.channels.fetch(fallbackChannelId) as TextChannel;
        fallbackChannel.send({embed: {
            color: "YELLOW",
            title: `${title.substring(0, 256)}`,
            description: `${url ? `[Message](${url})` : ""}\n\`\`\`${msg.substring(0, 2000)}\`\`\``,
            timestamp: date
        }});
    }

    async error(msg: string, title = "ERROR", url?: string): Promise<void> {
        const date = new Date();
        this.console("ERROR", msg, title, date);

        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        const fallbackChannel: TextChannel = await this.client.channels.fetch(fallbackChannelId) as TextChannel;
        fallbackChannel.send({embed: {
            color: "RED",
            title: `${title.substring(0, 256)}`,
            description: `${url ? `[Message](${url})` : ""}\n\`\`\`${msg.substring(0, 2000)}\`\`\``,
            timestamp: date
        }});
        if(process.env.NODE_ENV == "production"){
            await fallbackChannel.send("<@&774811862607986698> fix this ^^");
        }
    }

    reportException(e: Error, title: string,  url?: string): Promise<void> {
        return this.warn(`${e?.message ?? "No Message Given!"}\n${e?.stack ?? "No Stack Given!"}`, title ?? "No Title Given!");
    }

    async debug(msg: string, title = "DEBUG",  url?: string): Promise<void> {
        if(this._debug) {
            const date = new Date();
            this.console("DEBUG", msg, title, date);

            const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
            const fallbackChannel: TextChannel = await this.client.channels.fetch(fallbackChannelId) as TextChannel;
            // Using old embed format to get around child process version differences.
            fallbackChannel.send({embed: {
                color: "BLUE",
                title: `${title.substring(0, 256)}`,
                description: `${url ? `[Message](${url})` : ""}\n\`\`\`${msg.substring(0, 2000)}\`\`\``,
                timestamp: date
            }});
        } else {
            return Promise.resolve();
        }
    }

    async getLogChannel(): Promise<TextChannel> {
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType.FALLBACK);
        return await this.client.channels.fetch(fallbackChannelId) as TextChannel;
    }
}
