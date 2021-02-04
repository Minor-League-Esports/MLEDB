import {Mode} from "../../db/Enums/Mode";
import {Scrim} from "./Scrim";
import {ScrimType} from "./ScrimType";

export class ScrimSettings {
    constructor(scrim: Scrim) { 
        this.scrimType = scrim.scrimType;
        this.numGames = scrim.numGames;
        this.mode = scrim.mode;
    }
    
    scrimType: ScrimType;
    numGames: number;
    mode: Mode;
}