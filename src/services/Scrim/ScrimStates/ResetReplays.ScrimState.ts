import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const resetReplays = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    if (scrim.submitterDiscordId) {
        const user = await sss.discordClient.users.fetch(scrim.submitterDiscordId);
        if (scrim.resetReplaysReason) {
            user?.send(
                await sss.scrimQueuingService.getGenericEmbed(scrim, scrim.resetReplaysReason, {
                    title: "Your replay submission has been reset.",
                    includeSettings: true
                })
            );
        }
        else {
            user?.send(
                await sss.scrimQueuingService.getGenericEmbed(scrim, "Your replay submission has been reset.")
            );
        }
    }

    const replayMessage = await sss.scrimInternalService.getReplayMessage(scrim);
    if (replayMessage?.deletable) {
        replayMessage.delete();
    }

    await sss.scrimInternalService.resetReplays(scrim);
    await sss.scrimInternalService.clearLastReactor(scrim);
    await sss.scrimInternalService.clearCollectConfirmationFrom(scrim);
    await sss.set(scrim, ScrimState.AWAITING_REPLAYS);
    return;
};
