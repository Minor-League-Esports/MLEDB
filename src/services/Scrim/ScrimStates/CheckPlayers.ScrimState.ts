import {League} from "../../../models/db/Enums/League";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const checkPlayers = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    // We need to prep the queue message if it doesn't exist
    let queueMessage = await sss.scrimInternalService.getQueueMessage(scrim);
    if (!queueMessage) {
        queueMessage = await (await sss.scrimChannelService.getScrimChannel(scrim.isCasual ? League.UNKNOWN : scrim.league))
            .send(await sss.scrimQueuingService.getQueuingEmbed(scrim));
        await sss.scrimInternalService.setQueueMessage(scrim, queueMessage);
        sss.scrimQueuingService.setupQueuingEmbed(scrim, queueMessage);
    }

    // Check if we have any collections, and apply relevant settings.
    const collected = await sss.scrimInternalService.getCollected(scrim);
    if (collected.length) {
        switch (scrim.lastState) {
            case ScrimState.CONFIRM_PINGS:
                await sss.scrimCollectorService.applyConfirmPings(scrim);
                break;

            case ScrimState.COLLECT_PINGS:
                await sss.scrimCollectorService.applyCollectPings(scrim);
                break;

            case ScrimState.COLLECT_PLAYERS:
                await sss.scrimCollectorService.applyCollectPlayer(scrim);
                break;
        }
    }

    // Check to see if applying collections requires cancellation.
    if (scrim.cancelReason) {
        await sss.set(scrim, ScrimState.CANCEL);
        return;
    }

    // Get confirmation if we already have the pings, otherwise get the pings.
    // getCollectConfirmationFrom clears both of these fields when it's done.
    if (await sss.scrimInternalService.getCollectPingsFrom(scrim)) {
        await sss.scrimInternalService.getCollectConfirmationFrom(scrim)
            ? await sss.set(scrim, ScrimState.CONFIRM_PINGS)
            : await sss.set(scrim, ScrimState.COLLECT_PINGS);
        return;
    }

    // Update the queue message if necessary.
    if (scrim.isDirty) {
        await queueMessage.edit(await sss.scrimQueuingService.getQueuingEmbed(scrim));
        await sss.scrimInternalService.clean(scrim);
    }

    // We only care about the scrim being empty if we're not hosted
    if (!scrim.isHostedByAuthor &&
        await sss.scrimInternalService.isEmpty(scrim)) {
        await sss.set(scrim, ScrimState.EMPTY);
        return;
    }

    // We need to reset the host if they left
    // We could also do sss in the following if statement to save some checks,
    // but I do it here because we don't know if other things case about having a working host.
    await sss.scrimInternalService.setRandomHostIfNeeded(scrim);

    // If we're full, move on.
    if (await sss.scrimInternalService.isFull(scrim)) {
        await sss.scrimInternalService.clearCollectConfirmationFrom(scrim);
        await sss.scrimInternalService.clearCollectPingsFrom(scrim);
        await sss.set(scrim, ScrimState.FULL);
        return;
    }

    // lastReactor gets set whenever someone joins or leaves,
    // If lastReactor is not set when we reach sss, that means the
    // COLLECT_PLAYERS collector timed out, and we want to cancel
    if (scrim.lastReactor) {
        await sss.scrimInternalService.clearLastReactor(scrim);
        await sss.set(scrim, ScrimState.COLLECT_PLAYERS);
        return;
    }

    // If we're here, that means the collector timed out and ran .finally()
    // Since it timed out, we stop.
    await sss.scrimInternalService.setCancelReason(scrim, "Your scrim timed out while waiting for players to join.");
    await sss.set(scrim, ScrimState.CANCEL);
};
