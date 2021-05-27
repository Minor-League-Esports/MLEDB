import {inject, injectable} from "inversify";
import { Color } from "../../models/db/Enums/Color";
import {TYPES} from "../types";

export interface IColorService {

    getOtherColor(color: Color): Color;

}

@injectable()
export class ColorService implements IColorService {

    getOtherColor(color: Color): Color {
        switch (color) {
            case Color.BLUE:
                return Color.ORANGE;
            case Color.ORANGE:
                return Color.BLUE;
            default:
                throw new Error(`Could not getOtherColor for color=${color}`);
        }
    }

}