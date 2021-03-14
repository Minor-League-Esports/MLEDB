import {Client} from "@typeit/discord";
import {SeriesReplay} from "../../../models/db/SeriesReplay/SeriesReplay.type";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {IBallchasingService} from "../../Ballchasing/BallchasingService";
import {IDiscordLogService} from "../../DiscordLog/DiscordLogService";
import {lazyInject} from "../../inversify.config";
import {TYPES} from "../../types";
import {IScrimInternalService} from "../ScrimInternalService";
import {IScrimStateService} from "../ScrimStateService";

class ParseReplaysScrimState {
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    
    parseReplays = async (scrim: ScrimInternal): Promise<void> => {
        const user = await this.discordClient.users.fetch(scrim.hostDiscordId);
        const player = await this.sis.getSubmitter(scrim);
        if (!player) {
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
            return;
        }
        const seriesReplays: Array<SeriesReplay> = [];
        try {
            for (const apiResponse of await this.sis.getReplayDownloadResponses(scrim)) {
                seriesReplays.push(await this.ballchasingService.mapReplayStats(apiResponse));
            }
            console.log(JSON.stringify(seriesReplays));
        } catch (e) {
            await this.dls.reportException(e, `${scrim.state} ${user.tag ?? ""} Failed to map replays.`);
            await this.sis.setResetReplaysReason(scrim, "There was an error while trying to parse replays. Usually this means somebody played on an unreported account.");
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
            return;
        }

        await this.sis.setCollectConfirmationFrom(scrim, [player]);
        await this.sis.setSeriesReplays(scrim, seriesReplays);
        await this.sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
    }
}

const _scrimStateFunc = new ParseReplaysScrimState();
export const parseReplays = _scrimStateFunc.parseReplays.bind(_scrimStateFunc);
