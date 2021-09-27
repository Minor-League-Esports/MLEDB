import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { ILogService } from "../../Log/LogService";
import { Client } from "@typeit/discord";
import { TYPES } from "../../types";
import { BallchasingUploadResponse, IBallchasingService } from "../../Ballchasing/BallchasingService";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";
import { BallchasingApiResponse } from "../../../models/internal/BallchasingApiResponse/BallchasingApiResponse";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {Response} from "superagent";

class PullReplaysScrimState {
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.BallchasingService) ballchasingService: IBallchasingService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;

    pullReplays = async (scrim: ScrimInternal): Promise<void> => {
        const user = await this.discordClient.users.fetch(scrim.hostDiscordId);
        const player = await this.sis.getSubmitter(scrim);
        await this.ls.debug(JSON.stringify(scrim.replayUploadResponses, null, 2), "PULL_REPLAYS");
        if (!player) {
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
            return;
        }

        // Upload the replay files
        const bcUploadResponse: Array<BallchasingUploadResponse> = [];
        try {
            bcUploadResponse.push(...await this.sis.getReplayUploadResponses(scrim));
        }
        catch (e) {
            if (!(e instanceof Error)) throw e;
            await this.ls.reportException(e, `${scrim.state} ${user.tag ?? ""} Failed to upload replays.`);
            throw e;
        }

        // Download the replay files
        const responses: Array<Response> = [];
        try {
            for (const upload of bcUploadResponse) {
                responses.push(await this.ballchasingService.downloadReplay(upload.id));
            }
            if (responses.some(e => e.body?.status === "pending")) {
                throw new Error("Some replays are still pending.");
            }
        }
        catch (e) {
            if (!(e instanceof Error)) throw e;
            await this.ls.reportException(e, `${scrim.state} ${user.tag ?? ""} Failed to download replays.`);
            throw e;
        }

        // Attempt to parse the replay files
        // We catch this because we don't want this stage to force a retry loop
        // Instead we just want to immediately reset replays
        const bcApiResponses: Array<BallchasingApiResponse> = [];
        try {
            for (const response of responses) {
                bcApiResponses.push(await this.ballchasingService.getReplayStatsFromResponse(response));
            }
            await this.sis.pushReplayDownloadResponses(scrim, bcApiResponses);
        }
        catch (e) {
            if (!(e instanceof Error)) throw e;
            await this.ls.reportException(e, `${scrim.state} ${user.tag ?? ""} Failed to parse replays.`);
            await this.sis.setResetReplaysReason(scrim, "There was an error while attempting to parse your replays. Usually this means that one of your replays featured players switching teams after `GO!`.");
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
            return;
        }

        // We made it out alright
        await this.sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
    };

}

const _scrimStateFunc = new PullReplaysScrimState();
export const pullReplays = _scrimStateFunc.pullReplays.bind(_scrimStateFunc);
