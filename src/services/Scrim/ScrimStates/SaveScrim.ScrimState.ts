import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { TYPES } from "../../types";
import { IScrimManagerService } from "../ScrimManagerService";
import { IScrimStateService } from "../ScrimStateService";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import {ReportCardQueue} from "../../../jobs/Queues";
import {IEloService} from "../../Elo/EloService";

class SaveScrimScrimState {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @lazyInject(TYPES.EloService) eloService: IEloService;

    saveScrim = async (scrim: ScrimInternal): Promise<void> => {
        const series = await this.sms.saveScrimToDatabase(scrim);
        for (const replay of series.replays.getItems()) {
            await this.eloService.saveEloData(await this.eloService.calculatePlayerElos(replay.id));
        }
        const seriesId = scrim.seriesReplays[0].series.id;
        await ReportCardQueue.queue.add(seriesId.toString(),{seriesId});
        await this.sss.queueJob(scrim, ScrimState.DONE);

    };
}

const _scrimStateFunc = new SaveScrimScrimState();
export const saveScrim = _scrimStateFunc.saveScrim.bind(_scrimStateFunc);
