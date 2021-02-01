import {Mode} from "../../models/db/Enums/Mode";
import {injectable} from "inversify";

export interface IModeService {
    resolveMode(modeName: string): Mode;
}

@injectable()
export class ModeService implements IModeService {
    resolveMode(modeName: string): Mode {
        switch (modeName.toUpperCase()) {
            case "2":
            case "TWO":
            case "2S":
            case "TWOS":
            case "DOUBLES":
                return Mode.DOUBLES;
            case "3":
            case "THREE":
            case "3S":
            case "THREES":
            case "STANDARD":
                return Mode.STANDARD;
            default:
                throw new Error(`Could not parse ${modeName} into a Mode`);
        }
    }

}