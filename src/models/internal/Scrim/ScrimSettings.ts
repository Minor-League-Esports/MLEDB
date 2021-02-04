import {Mode} from "../../db/Enums/Mode";
import {ScrimInternal} from "./Scrim";
import {ScrimType} from "./ScrimType";

export class ScrimSettings {
    constructor(scrim: ScrimInternal) { 
        this.scrimType = scrim.scrimType;
        this.numGames = scrim.numGames;
        this.mode = scrim.mode;
    }
    
    scrimType: ScrimType;
    numGames: number;
    mode: Mode;
}