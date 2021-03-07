import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { TYPES } from "../../types";
import { IScrimManagerService } from "../ScrimManagerService";
import { IScrimStateService } from "../ScrimStateService";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import {ReportCardQueue} from "../../../jobs/Queues";

class SaveScrimScrimState {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;

    saveScrim = async (scrim: ScrimInternal): Promise<void> => {
        await this.sms.saveScrimToDatabase(scrim);
        const seriesId = scrim.seriesReplays[0].series.id;
        await ReportCardQueue.queue.add(seriesId.toString(),{seriesId});
        await this.sss.queueJob(scrim, ScrimState.DONE);

    };
}

const _scrimStateFunc = new SaveScrimScrimState();
export const saveScrim = _scrimStateFunc.saveScrim.bind(_scrimStateFunc);
