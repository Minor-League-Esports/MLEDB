import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { TYPES } from "../../types";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimPendingService } from "../ScrimPendingService";
import { IScrimStateService } from "../ScrimStateService";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";

class AwaitingReplaysScrimState {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;

    verifyReplays = async (scrim: ScrimInternal): Promise<void> => {
        try {
            await this.scrimPendingService.getReplayConfirmationEmbed(scrim);
        }
        catch (e) {
            throw new Error("Failed to generate confirmation message.");
        }

        await this.sis.setReplaysVerified(scrim);
        await this.sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
        return;
    };

}

const _scrimStateFunc = new AwaitingReplaysScrimState();
export const verifyReplays = _scrimStateFunc.verifyReplays.bind(_scrimStateFunc);
