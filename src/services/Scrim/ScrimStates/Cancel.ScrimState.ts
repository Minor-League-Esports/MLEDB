import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import { lazyInject } from "../../inversify.config";
import { TYPES } from "../../types";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";

class CancelScrimState {
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;

    cancel = async (scrim: ScrimInternal): Promise<void> => {
        if (!scrim.cancelReason) {
            await this.sis.setCancelReason(scrim, "An internal process cancelled scrim.");
        }
        await this.sss.queueJob(scrim, ScrimState.DONE);
    };
}

const _scrimStateFunc = new CancelScrimState();
export const cancel = _scrimStateFunc.cancel.bind(_scrimStateFunc);
