import { awaitingReplays } from "./AwaitingReplays.ScrimState";
import { cancel } from "./Cancel.ScrimState";
import { checkPlayers } from "./CheckPlayers.ScrimState";
import { checkReplays } from "./CheckReplays.ScrimState";
import { checkSettings } from "./CheckSettings.ScrimState";
import { collectPings } from "./CollectPings.ScrimState";
import { collectPlayers } from "./CollectPlayers.ScrimState";
import { collectReplays } from "./CollectReplays.ScrimState";
import { collectSettings } from "./CollectSettings.ScrimState";
import { confirmPings } from "./ConfirmPings.ScrimState";
import { confirmReplays } from "./ConfirmReplays.ScrimState";
import { done } from "./Done.ScrimState";
import { empty } from "./Empty.ScrimState";
import { full } from "./Full.ScrimState";
import { parseReplays } from "./ParseReplays.ScrimState";
import { pullReplays } from "./PullReplays.ScrimState";
import { resetReplays } from "./ResetReplays.ScrimState";
import { saveScrim } from "./SaveScrim.ScrimState";
import { verifyReplays } from "./VerifyReplays.ScrimState";

export const ScrimStateFuncs = {
    checkSettings: checkSettings,
    collectSettings: collectSettings,
    checkPlayers: checkPlayers,
    collectPlayers: collectPlayers,
    collectPings: collectPings,
    confirmPings: confirmPings,
    full: full,
    empty: empty,
    checkReplays: checkReplays,
    resetReplays: resetReplays,
    awaitingReplays: awaitingReplays,
    collectReplays: collectReplays,
    pullReplays: pullReplays,
    parseReplays: parseReplays,
    verifyReplays: verifyReplays,
    confirmReplays: confirmReplays,
    saveScrim: saveScrim,
    cancel: cancel,
    done: done,
};
