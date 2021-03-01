import {Mode} from "../../db/Enums/Mode";
import {ScrimInternal} from "./Scrim";
import {ScrimType} from "../../db/Enums/ScrimType";

export class ScrimSettings {
    constructor(scrim: ScrimInternal) {
        this.scrimType = scrim.scrimType;
        this.isCasual = scrim.isCasual;
        this.numGames = scrim.numGames;
        this.mode = scrim.mode;
        if (scrim.authorCanHost) {this.isHosted = scrim.isHostedByAuthor;}
    }

    scrimType: ScrimType;
    isCasual: boolean;
    numGames: number;
    mode: Mode;
    isHosted: boolean;
}