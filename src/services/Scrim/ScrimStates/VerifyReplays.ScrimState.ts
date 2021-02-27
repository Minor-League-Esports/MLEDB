import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const verifyReplays = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    try {
        await sss.scrimPendingService.getReplayConfirmationEmbed(scrim);
    }
    catch (e) {
        throw new Error("Failed to generate confirmation message.");
    }

    await sss.scrimInternalService.setReplaysVerified(scrim);
    await sss.set(scrim, ScrimState.CHECK_REPLAYS);
    return;
};
