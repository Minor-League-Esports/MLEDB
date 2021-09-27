"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScrimStateFuncs = void 0;
const AwaitingReplays_ScrimState_1 = require("./AwaitingReplays.ScrimState");
const Cancel_ScrimState_1 = require("./Cancel.ScrimState");
const CheckPlayers_ScrimState_1 = require("./CheckPlayers.ScrimState");
const CheckReplays_ScrimState_1 = require("./CheckReplays.ScrimState");
const CheckSettings_ScrimState_1 = require("./CheckSettings.ScrimState");
const CollectPings_ScrimState_1 = require("./CollectPings.ScrimState");
const CollectPlayers_ScrimState_1 = require("./CollectPlayers.ScrimState");
const CollectReplays_ScrimState_1 = require("./CollectReplays.ScrimState");
const CollectSettings_ScrimState_1 = require("./CollectSettings.ScrimState");
const ConfirmPings_ScrimState_1 = require("./ConfirmPings.ScrimState");
const ConfirmReplays_ScrimState_1 = require("./ConfirmReplays.ScrimState");
const Done_ScrimState_1 = require("./Done.ScrimState");
const Empty_ScrimState_1 = require("./Empty.ScrimState");
const Full_ScrimState_1 = require("./Full.ScrimState");
const ParseReplays_ScrimState_1 = require("./ParseReplays.ScrimState");
const PullReplays_ScrimState_1 = require("./PullReplays.ScrimState");
const ResetReplays_ScrimState_1 = require("./ResetReplays.ScrimState");
const SaveScrim_ScrimState_1 = require("./SaveScrim.ScrimState");
const VerifyReplays_ScrimState_1 = require("./VerifyReplays.ScrimState");
exports.ScrimStateFuncs = {
    checkSettings: CheckSettings_ScrimState_1.checkSettings,
    collectSettings: CollectSettings_ScrimState_1.collectSettings,
    checkPlayers: CheckPlayers_ScrimState_1.checkPlayers,
    collectPlayers: CollectPlayers_ScrimState_1.collectPlayers,
    collectPings: CollectPings_ScrimState_1.collectPings,
    confirmPings: ConfirmPings_ScrimState_1.confirmPings,
    full: Full_ScrimState_1.full,
    empty: Empty_ScrimState_1.empty,
    checkReplays: CheckReplays_ScrimState_1.checkReplays,
    resetReplays: ResetReplays_ScrimState_1.resetReplays,
    awaitingReplays: AwaitingReplays_ScrimState_1.awaitingReplays,
    collectReplays: CollectReplays_ScrimState_1.collectReplays,
    pullReplays: PullReplays_ScrimState_1.pullReplays,
    parseReplays: ParseReplays_ScrimState_1.parseReplays,
    verifyReplays: VerifyReplays_ScrimState_1.verifyReplays,
    confirmReplays: ConfirmReplays_ScrimState_1.confirmReplays,
    saveScrim: SaveScrim_ScrimState_1.saveScrim,
    cancel: Cancel_ScrimState_1.cancel,
    done: Done_ScrimState_1.done
};
