import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {lazyInject} from "../../inversify.config";
import {TYPES} from "../../types";
import {IScrimManagerService} from "../ScrimManagerService";
import {IScrimStateService} from "../ScrimStateService";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {EligibilityQueue, ReportCardQueue} from "../../../jobs/Queues";
import {IEloService} from "../../Elo/EloService";
import {ILogService} from "../../Log/LogService";
import {MikroORM} from "@mikro-orm/core";
import {ISeriesService} from "../../Series/SeriesService";
import {IEloDbService} from "../../Elo/EloDbService";
import {IScrimInternalService} from "../ScrimInternalService";
import {IContextService} from "../../Context/ContextService";

class SaveScrimScrimState {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.SeriesService) seriesService: ISeriesService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ContextService) cs: IContextService;


    saveScrim = async (scrim: ScrimInternal): Promise<void> => {
        let dbScrimId: number;
        const stupidReplays = JSON.parse(JSON.stringify(scrim.seriesReplays));
        await this.cs.set("scrim-state", scrim.state);

        // Get a fresh identity map
        try {
            await this.ls.log(1);
            const series = await this.sms.saveScrimToDatabase(scrim);
            await this.ls.debug("Saving elo for replays...\n" + JSON.stringify(series.replays.getItems().map(r => r.id)), "Saving ELO!");
            await this.ls.log(2);
            const _series = await this.seriesService.getSeriesById(series.id, false);
            try {
                await this.ls.log(3);
                for (const replay of _series.replays.getItems()) {
                    await this.ls.log("elo");
                    const elos = await this.eloService.calculatePlayerElos(replay.id);
                    await this.eloDbService.saveEloData(elos);
                }
                await this.ls.log(4);
                dbScrimId = series.scrim?.id as number; // We just saved the series with a scrim so we know this is not undefined
                scrim.seriesReplays = stupidReplays;
                await Promise.all([
                    this.sss.queueJob(scrim, ScrimState.DONE),
                    ReportCardQueue.queue.add(series.id.toString(), {seriesId: series.id}),
                    EligibilityQueue.queue.add(dbScrimId.toString(), {dbScrimId})
                ]);
                await this.ls.log(5);
                return;
            } catch (e) { //Saving Elo Catch
                if (!(e instanceof Error)) throw e;
                await this.ls.reportException(e, "Error Saving Scrim ELO!");
                await this.sis.setCancelReason(scrim, "There was a problem saving scrim to the database please contact a bot team member. Scrim will Cancel.");
                await this.sss.queueJob(scrim, ScrimState.CANCEL);
            }
        } catch (e) { //Saving Series Catch. Always happens before elo so if series didnt save then that means nothing else tried to save so just try again
            if (!(e instanceof Error)) throw e;
            await this.ls.reportException(e, "Saving Scrim Error. This means there is now likely broken data!");
            await this.sis.setCancelReason(scrim, "There was a problem saving your scrim. Please try again. If this problem persists contact a bot team member");
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
        }

    }
}

const _scrimStateFunc = new SaveScrimScrimState();
export const saveScrim = _scrimStateFunc.saveScrim.bind(_scrimStateFunc);
