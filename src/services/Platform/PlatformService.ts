import { injectable } from "inversify";
import { Platform } from "../../models/db/Enums/Platform";

export interface IPlatformService {
    resolvePlatform(name: string): Platform;
    platformToRtn(platform: Platform): string;
}

@injectable()
export class PlatformService implements IPlatformService {
    resolvePlatform(name: string): Platform {
        switch (name.toUpperCase()) {
            case "STEAM":
                return Platform.STEAM;
            case "EPIC":
                return Platform.EPIC;
            case "PSN":
            case "PS3":
            case "PS4":
            case "PS5":
                return Platform.PS4;
            case "XBOX":
            case "MSN":
                return Platform.XBOX;
            default:
                return Platform.UNKNOWN;
        }
    }
    platformToRtn(platform: Platform): string {
        switch (platform) {
            case Platform.EPIC:
                return "epic";
            case Platform.PS4:
                return "psn";
            case Platform.STEAM:
                return "steam";
            case Platform.XBOX:
                return "xbl";
            case Platform.UNKNOWN:
                throw new Error("Unable to identify rtn version of Unknown Platform!");
        }
    }
}
