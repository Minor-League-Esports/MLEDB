import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {lazyInject} from "../../inversify.config";
import {TYPES} from "../../types";
import {IScrimManagerService} from "../ScrimManagerService";
import {IScrimStateService} from "../ScrimStateService";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {EligibilityQueue, ReportCardQueue} from "../../../jobs/Queues";
import {IEloService} from "../../Elo/EloService";
import {DiscordLogService} from "../../DiscordLog/DiscordLogService";
import {MikroORM, RequestContext} from "@mikro-orm/core";
import {ISeriesService} from "../../Series/SeriesService";
import {IEloDbService} from "../../Elo/EloDbService";

class SaveScrimScrimState {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @lazyInject(TYPES.DiscordLogService) dls: DiscordLogService;
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;
    @lazyInject(TYPES.ORM) orm: MikroORM;
    @lazyInject(TYPES.SeriesService) seriesService: ISeriesService;

    saveScrim = (scrim: ScrimInternal): Promise<void> => {
        return new Promise<void>((resolve, reject) => {
            // Get a fresh identity map
            RequestContext.create(this.orm.em, async () => {
                try {
                    console.log(JSON.stringify(scrim));
                    const series = await this.sms.saveScrimToDatabase(scrim);
                    await this.dls.debug("Saving elo for replays...\n" + JSON.stringify(series.replays.getItems().map(r => r.id)), "Saving ELO!");
                    const _series = await this.seriesService.getSeriesById(series.id, true);
                    try {
                        const seriesId = _series.id;
                        for (const replay of _series.replays.getItems()) {
                            const elos = await this.eloService.calculatePlayerElos(replay.id);
                            await this.eloDbService.saveEloData(elos);
                        }
                        const dbScrimId = series.scrim?.id as number; // We just saved the series with a scrim so we know this is not undefined
                        ReportCardQueue.queue.add(seriesId.toString(), {seriesId});
                        EligibilityQueue.queue.add(dbScrimId.toString(), {dbScrimId});
                        this.sss.queueJob(scrim, ScrimState.DONE);
                        resolve();
                        return;
                    } catch (e) {
                        await this.dls.reportException(e, "Error Saving Scrim ELO!");
                        throw e;
                        return;
                    }
                } catch (e) {
                    await this.dls.reportException(e, "Saving Scrim Error. This means there is now likely broken data!");
                    await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
                    reject(e);
                    return;
                }
            });
        });
    }
}

const _scrimStateFunc = new SaveScrimScrimState();
export const saveScrim = _scrimStateFunc.saveScrim.bind(_scrimStateFunc);
