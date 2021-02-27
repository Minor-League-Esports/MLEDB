import {Snowflake} from "discord.js";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const checkReplays = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    // If nothing is collected and we don't have replays, we're waiting for someone to run the command.
    const collected = await sss.scrimInternalService.getCollected(scrim);
    if (!collected.length &&
        !(await sss.scrimInternalService.hasCollectedAllReplays(scrim))) {
        await sss.set(scrim, ScrimState.RESET_REPLAYS);
        return;
    }

    // Upload the replays
    if (!(await sss.scrimInternalService.hasUploadedAllReplays(scrim))) {
        await sss.scrimCollectorService.applyCollectReplays(scrim);
    }

    // If any replays are errored, we need to ask for new replays and restart.
    // Send a message to ping everyone in the scrim asking for replays, and go back to COLLECT_REPLAYS
    let replayErrorMessage = await sss.scrimInternalService.getReplayErrorMessage(scrim);
    const errors = (await sss.scrimInternalService.getReplayUploadResponses(scrim)).filter(e => !(e.id && e.location)).length;
    if (errors) {
        const replayMessage = await sss.scrimInternalService.getReplayMessage(scrim);
        if (!replayMessage) {
            await sss.set(scrim, ScrimState.CANCEL);
            return;
        }
        if (!replayErrorMessage) {
            replayErrorMessage = await (await sss.discordClient.users.fetch(scrim.submitterDiscordId as Snowflake))
                ?.send(await sss.scrimQueuingService.getGenericEmbed(
                    scrim,
                    `${errors} uploaded replay files returned errors from Ballchasing. Replay collection has been cancelled, please try again.`)
                );
            await sss.scrimInternalService.setReplayErrorMessage(scrim, replayErrorMessage);
        }

        await sss.set(scrim, ScrimState.RESET_REPLAYS);
        return;
    }
    if (replayErrorMessage?.deletable) {
        replayErrorMessage.delete();
    }

    // If we got here then all the replays are processed and accounted for.
    // We need to get the data back from ballchasing now.
    // sss step try...catches itself into going back to CHECK_REPLAYS, 
    // so if it fails we'll end up right here again.
    if (!scrim.seriesReplays.length) {
        await sss.set(scrim, ScrimState.PULL_REPLAYS);
        return;
    }

    // Run internal replay verifications before asking for player verification.
    if (!scrim.replaysVerified) {
        await sss.set(scrim, ScrimState.VERIFY_REPLAYS);
        return;
    }

    // If we haven't set ourselves up for confirmation, do so
    // Otherwise, apply that confirmation
    if (scrim.lastState === ScrimState.CONFIRM_REPLAYS) {
        await sss.scrimCollectorService.applyConfirmReplays(scrim);
    }
    else {
        const player = await sss.playerService.getPlayerByDiscordId(scrim.submitterDiscordId as Snowflake);
        await sss.scrimInternalService.setCollectConfirmationFrom(
            scrim,
            [player]
        );
        await sss.set(scrim, ScrimState.CONFIRM_REPLAYS);
        return;
    }

    // If we're back here, that means somebody verified or cancelled.
    // If we got verified, then end it.
    // Otherwise, start the replay process over again.
    if (scrim.hasConfirmed.length) {
        await sss.scrimInternalService.clearCollectConfirmationFrom(scrim);
        await sss.set(scrim, ScrimState.SAVE_SCRIM);
        return;
    } else {
        await sss.scrimInternalService.setResetReplaysReason(scrim, "You cancelled verification.");
        await sss.set(scrim, ScrimState.RESET_REPLAYS);
        return;
    }
};
