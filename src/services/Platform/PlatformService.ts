import {injectable} from "inversify";
import {Platform} from "../../models/db/Enums/Platform";

export interface IPlatformService {
    resolvePlatform(name: string): Platform
}

@injectable()
export class PlatformService implements IPlatformService {
    resolvePlatform(name: string): Platform {
        switch(name.toUpperCase()) {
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

}