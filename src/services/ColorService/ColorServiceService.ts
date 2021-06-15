import { inject, injectable } from "inversify";
import { Color } from "../../models/db/Enums/Color";
import { TYPES } from "../types";

export interface IColorService {
    getOtherColor(color?: Color): Color | null;
}

@injectable()
export class ColorService implements IColorService {
    /**
     * Get the opposite color of the input.
     * @param color The color to get the opposite color for
     * @returns Returns the opposite of the input color, Blue->Orange, Orange->Blue. Returns null if the input color is null.
     */
    getOtherColor(color?: Color): Color | null {
        switch (color) {
            case null:
                return null;
            case Color.BLUE:
                return Color.ORANGE;
            case Color.ORANGE:
                return Color.BLUE;
            default:
                throw new Error(`Could not getOtherColor for color=${color}`);
        }
    }
}
