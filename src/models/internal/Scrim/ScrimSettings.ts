import {Mode} from "../../db/Enums/Mode";
import {ScrimInternal} from "./Scrim";
import {ScrimType} from "./ScrimType";

export class ScrimSettings {
    constructor(scrim: ScrimInternal) { 
        this.scrimType = scrim.scrimType;
        this.numGames = scrim.numGames;
        this.mode = scrim.mode;
        if (scrim.authorCanHost &&
            scrim.isHosted !== undefined) { 
            this.isHosted = scrim.isHosted;
        }
    }
    
    scrimType: ScrimType;
    numGames: number;
    mode: Mode;
    isHosted: boolean;
}