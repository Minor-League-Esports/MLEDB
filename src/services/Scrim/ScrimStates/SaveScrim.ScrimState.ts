import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const saveScrim = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    await sss.scrimManagerService.saveScrimToDatabase(scrim);
    await sss.set(scrim, ScrimState.DONE);
};
