import {Mode} from "../../models/db/Enums/Mode";
import {injectable} from "inversify";

export interface IModeService {
    resolveMode(modeName: string): Mode;
}

@injectable()
export class ModeService implements IModeService {
    resolveMode(modeName: string): Mode {
        switch (modeName.toUpperCase()) {
            case "1":
            case "ONE":
            case "1S":
            case "2S":
            case "SOLO":
            case "SOLOS":
            case "1v1":
            case "1vs1":
                return Mode.SOLO;
            case "2":
            case "TWO":
            case "2S":
            case "TWOS":
            case "DOUBLE":
            case "DOUBLES":
            case "2v2":
            case "2vs2":
                return Mode.DOUBLES;
            case "3":
            case "THREE":
            case "3S":
            case "THREES":
            case "STANDARD":
            case "3v3":
            case "3vs3":
                return Mode.STANDARD;
            default:
                throw new Error(`Could not parse ${modeName} into a Mode`);
        }
    }

}