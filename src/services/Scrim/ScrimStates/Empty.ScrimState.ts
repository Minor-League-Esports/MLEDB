import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const empty = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    await sss.scrimInternalService.setCancelReason(scrim, "Your scrim is empty.");
    await sss.set(scrim, ScrimState.CANCEL);
};
