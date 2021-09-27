"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScrimSettings = void 0;
class ScrimSettings {
    constructor(scrim) {
        this.scrimType = scrim.scrimType;
        this.isCasual = scrim.isCasual;
        this.numGames = scrim.numGames;
        this.mode = scrim.mode;
        this.isHosted = scrim.isHostedByAuthor;
    }
}
exports.ScrimSettings = ScrimSettings;
