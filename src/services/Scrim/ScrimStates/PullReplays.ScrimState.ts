import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { IDiscordLogService } from "../../DiscordLog/DiscordLogService";
import { Client } from "@typeit/discord";
import { TYPES } from "../../types";
import { BallchasingUploadResponse, IBallchasingService } from "../../Ballchasing/BallchasingService";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";
import { SeriesReplay } from "../../../models/db/SeriesReplay/SeriesReplay.type";
import { BallchasingApiResponse } from "../../../models/internal/BallchasingApiResponse/BallchasingApiResponse";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";

class PullReplaysScrimState {
    @lazyInject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;

    pullReplays = async (scrim: ScrimInternal): Promise<void> => {
        const user = await this.discordClient.users.fetch(scrim.hostDiscordId);
        const player = await this.sis.getSubmitter(scrim);
        if (!player) {
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
            return;
        }

        const bcUploadResponse: Array<BallchasingUploadResponse> = [];
        try {
            bcUploadResponse.push(...await this.sis.getReplayUploadResponses(scrim));
        }
        catch (e) {
            console.log(e);
            if (!e.hasOwnProperty("message")) e.message = "Unknown Error";
            await this.dls.reportException(e, `${scrim.state} ${user.tag ?? ""} Failed to upload replays.`);
            throw e;
        }

        const bcApiResponse: Array<BallchasingApiResponse> = [];
        try {
            for (const upload of bcUploadResponse) {
                bcApiResponse.push(await this.ballchasingService.getReplayStats(upload.id));
            }
        }
        catch (e) {
            await this.dls.reportException(e, `${scrim.state} ${user.tag ?? ""} Failed to download replays.`);
            throw e;
        }

        const seriesReplays: Array<SeriesReplay> = [];
        try {
            for (const apiResponse of bcApiResponse) {
                seriesReplays.push(await this.ballchasingService.mapReplayStats(apiResponse));
            }
        } catch (e) {
            await this.dls.reportException(e, `${scrim.state} ${user.tag ?? ""} Failed to map replays.`);
            throw e;
        }

        await this.sis.setCollectConfirmationFrom(scrim, [player]);
        await this.sis.setSeriesReplays(scrim, seriesReplays);
        await this.sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
    };

}

const _scrimStateFunc = new PullReplaysScrimState();
export const pullReplays = _scrimStateFunc.pullReplays.bind(_scrimStateFunc);
