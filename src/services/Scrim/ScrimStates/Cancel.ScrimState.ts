import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const cancel = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    if (!scrim.cancelReason) {
        await sss.sis.setCancelReason(scrim, "An internal process cancelled sss scrim.");
    }
    await sss.queueJob(scrim, ScrimState.DONE);
};
