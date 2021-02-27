import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const saveScrim = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    await sss.sms.saveScrimToDatabase(scrim);
    await sss.queueJob(scrim, ScrimState.DONE);
};
