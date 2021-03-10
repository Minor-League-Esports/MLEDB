import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { Client } from "@typeit/discord";
import { TYPES } from "../../types";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import {IDiscordEmbedService} from "../../DiscordEmbedService/DiscordEmbedService";

class ResetReplaysScrimState {
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;

    resetReplays = async (scrim: ScrimInternal): Promise<void> => {
        if (scrim.submitterDiscordId) {
            const user = await this.discordClient.users.fetch(scrim.submitterDiscordId);
            if (scrim.resetReplaysReason) {
                user?.send(await this.des.getGenericEmbed(
                    "Your replay submission has been reset for the following reasons.",
                    scrim.resetReplaysReason,
                    scrim.league
                ));
            }
            else {
                user?.send(await this.des.getGenericEmbed(
                    "Your replay submission has been reset.",
                    undefined,
                    scrim.league
                ));
            }
        }

        const replayMessage = await this.sis.getReplayMessage(scrim);
        if (replayMessage?.deletable) {
            replayMessage.delete();
        }

        await this.sis.resetReplays(scrim);
        await this.sis.clearLastReactor(scrim);
        await this.sis.clearCollectConfirmationFrom(scrim);
        await this.sss.queueJob(scrim, ScrimState.AWAITING_REPLAYS);
        return;
    };
}

const _scrimStateFunc = new ResetReplaysScrimState();
export const resetReplays = _scrimStateFunc.resetReplays.bind(_scrimStateFunc);
