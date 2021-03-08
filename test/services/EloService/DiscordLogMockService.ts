import {IDiscordLogService} from "../../../src/services/DiscordLog/DiscordLogService";
import {injectable} from "inversify";

@injectable()
export class DiscordLogMockService implements IDiscordLogService {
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

}