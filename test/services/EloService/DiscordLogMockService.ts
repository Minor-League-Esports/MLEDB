import { ILogService } from "../../../src/services/Log/LogService";
import { injectable } from "inversify";
import { Client, Guild, TextChannel } from "discord.js";

@injectable()
export class DiscordLogMockService implements ILogService {
    debug(): Promise<void> {
        return Promise.resolve(undefined);
    }

    error(): Promise<void> {
        return Promise.resolve(undefined);
    }

    log(): Promise<void> {
        return Promise.resolve(undefined);
    }

    reportException(): Promise<void> {
        return Promise.resolve(undefined);
    }

    warn(): Promise<void> {
        return Promise.resolve(undefined);
    }

    getLogChannel(): Promise<TextChannel> {
        return Promise.resolve(new TextChannel(new Guild(new Client(), {})));
    }
}
