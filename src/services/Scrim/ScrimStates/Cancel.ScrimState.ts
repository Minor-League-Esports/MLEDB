import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {IScrimStateService} from "../ScrimStateService";
import {lazyInject} from "../../inversify.config";
import {IScrimInternalService} from "../ScrimInternalService";
import {TYPES} from "../../types";

class CancelScrimState {
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;

    cancel = async (scrim: ScrimInternal): Promise<void> => {
        if (!scrim.cancelReason) {
            await this.sis.setCancelReason(scrim, "An internal process cancelled sss scrim.");
        }
        await this.sss.queueJob(scrim, ScrimState.DONE);
    };
}

const css = new CancelScrimState();
export const cancel = css.cancel.bind(css);