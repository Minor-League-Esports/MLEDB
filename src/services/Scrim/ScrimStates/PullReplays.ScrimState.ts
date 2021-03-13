import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { IDiscordLogService } from "../../DiscordLog/DiscordLogService";
import { Client } from "@typeit/discord";
import { TYPES } from "../../types";
import { BallchasingUploadResponse, IBallchasingService } from "../../Ballchasing/BallchasingService";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";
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
        await this.dls.debug(JSON.stringify(scrim.replayUploadResponses, null, 2), "PULL_REPLAYS");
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

        const bcApiResponses: Array<BallchasingApiResponse> = [];
        try {
            for (const upload of bcUploadResponse) {
                bcApiResponses.push(await this.ballchasingService.getReplayStats(upload.id));
            }
            if (bcApiResponses.some(e => e.status === "pending")) { 
                throw new Error("Some replays are still pending.");
            }
            await this.sis.pushReplayDownloadResponses(scrim, bcApiResponses);
        }
        catch (e) {
            await this.dls.reportException(e, `${scrim.state} ${user.tag ?? ""} Failed to download replays.`);
            throw e;
        }

        await this.sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
    };

}

const _scrimStateFunc = new PullReplaysScrimState();
export const pullReplays = _scrimStateFunc.pullReplays.bind(_scrimStateFunc);
