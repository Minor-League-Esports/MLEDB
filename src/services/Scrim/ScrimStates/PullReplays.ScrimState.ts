import {SeriesReplay} from "../../../models/db/SeriesReplay/SeriesReplay.type";
import {BallchasingApiResponse} from "../../../models/internal/BallchasingApiResponse/BallchasingApiResponse";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {BallchasingUploadResponse} from "../../Ballchasing/BallchasingService";
import {ScrimStateService} from "../ScrimStateService";

export const pullReplays = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    const user = await sss.discordClient.users.fetch(scrim.hostDiscordId);
    const player = await sss.scrimInternalService.getSubmitter(scrim);
    if (!player) {
        await sss.set(scrim, ScrimState.RESET_REPLAYS);
        return;
    }

    const bcUploadResponse: Array<BallchasingUploadResponse> = [];
    try {
        bcUploadResponse.push(...await sss.scrimInternalService.getReplayUploadResponses(scrim));
    }
    catch (e) {
        console.log(e);
        if (!e.hasOwnProperty("message")) e.message = "Unknown Error";
        await sss.dls.reportException(e, `${scrim.state} ${user.tag ?? ""} Failed to upload replays.`);
        throw e;
    }

    const bcApiResponse: Array<BallchasingApiResponse> = [];
    try {
        for (const upload of bcUploadResponse) {
            bcApiResponse.push(await sss.ballchasingService.getReplayStats(upload.id));
        }
    }
    catch (e) {
        await sss.dls.reportException(e, `${scrim.state} ${user.tag ?? ""} Failed to download replays.`);
        throw e;
    }

    const seriesReplays: Array<SeriesReplay> = [];
    try {
        for (const apiResponse of bcApiResponse) {
            seriesReplays.push(await sss.ballchasingService.mapReplayStats(apiResponse));
        }
    } catch (e) {
        await sss.dls.reportException(e, `${scrim.state} ${user.tag ?? ""} Failed to map replays.`);
        throw e;
    }

    await sss.scrimInternalService.setCollectConfirmationFrom(scrim, [player]);
    await sss.scrimInternalService.setSeriesReplays(scrim, seriesReplays);
    await sss.set(scrim, ScrimState.CHECK_REPLAYS);
};
