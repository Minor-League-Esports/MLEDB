"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Collected = exports.RawCollected = exports.ScrimInternal = void 0;
const ScrimType_1 = require("../../db/Enums/ScrimType");
const Mode_1 = require("../../db/Enums/Mode");
const inversify_1 = require("inversify");
const types_1 = require("../../../services/types");
const League_1 = require("../../db/Enums/League");
class ScrimInternal {
    constructor(player) {
        var _a, _b, _c, _d;
        this.isDirty = false;
        this.filledAtTimeOut = 1000 * 60 * 60 * 2;
        this.league = League_1.League.UNKNOWN;
        this.collectConfirmationFrom = [];
        this.hasConfirmed = [];
        this.scrimType = ScrimType_1.ScrimType.BEST_OF;
        this.isCasual = true;
        this.numGames = 5;
        this.mode = Mode_1.Mode.DOUBLES;
        this.isHostedByAuthor = false;
        this.replayFilesCollected = 0;
        this.replayUploadResponses = [];
        this.replayDownloadResponses = [];
        this.seriesReplays = [];
        this.replaysVerified = false;
        this.baseScrimPoints = 0;
        this.teams = []; // used for not round-robin
        this.gameOrder = []; // used for round robin
        this.messageIds = [];
        this.collected = [];
        this.authorDiscordId = player.discordId;
        this.playerDiscordIds = [player.discordId];
        // "Host" just means the person who will end up creating the lobby.
        // It defaults to the author, and gets reset if the author leaves later.
        // Probably needs a better name.
        this.hostDiscordId = player.discordId;
        // TODO: Captains? Not sure how to get them synchronously
        this.authorCanHost =
            player.id === ((_a = player.team.franchiseManager) === null || _a === void 0 ? void 0 : _a.id) ||
                player.id === ((_b = player.team.generalManager) === null || _b === void 0 ? void 0 : _b.id) ||
                player.id === ((_c = player.team.doublesAssistantGeneralManager) === null || _c === void 0 ? void 0 : _c.id) ||
                player.id === ((_d = player.team.standardAssistantGeneralManager) === null || _d === void 0 ? void 0 : _d.id);
    }
}
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], ScrimInternal.prototype, "playerService", void 0);
exports.ScrimInternal = ScrimInternal;
class RawCollected {
}
exports.RawCollected = RawCollected;
class Collected {
}
exports.Collected = Collected;
