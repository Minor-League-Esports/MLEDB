import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { TYPES } from "../../types";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";

class EmptyScrimState {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;

    empty = async (scrim: ScrimInternal): Promise<void> => {
        await this.sis.setCancelReason(scrim, "Your scrim is empty.");
        await this.sss.queueJob(scrim, ScrimState.CANCEL);
    };

}

const _scrimStateFunc = new EmptyScrimState();
export const empty = _scrimStateFunc.empty.bind(_scrimStateFunc);
