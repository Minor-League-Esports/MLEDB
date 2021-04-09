import {ILogService} from "../../../src/services/Log/LogService";
import {injectable} from "inversify";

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

}