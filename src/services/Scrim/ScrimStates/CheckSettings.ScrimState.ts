import {Message} from "discord.js";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const checkSettings = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    // Send the settings message if we haven't already.
    let setupMessage = await sss.scrimInternalService.getSetupMessage(scrim);
    if (!setupMessage) {
        setupMessage = await (await sss.discordClient.users.fetch(scrim.authorDiscordId))
            ?.send(await sss.scrimSetupService.getSetupEmbed(scrim)) as Message;
        await sss.scrimInternalService.setSetupMessage(scrim, setupMessage);
        sss.scrimSetupService.prepareSetupEmbed(scrim, setupMessage);
    }

    // Check if we have a collected reaction, and apply the relevant setting.
    for (const col of await sss.scrimInternalService.getCollected(scrim)) {
        if (col.emoji && col.user) {
            await sss.scrimCollectorService.applyCollectSettings(scrim);
        }
    }

    // Check to see if applying collections requires cancellation.
    if (scrim.cancelReason) {
        await sss.set(scrim, ScrimState.CANCEL);
        return;
    }

    // Update the settings message if necessary.
    if (scrim.isDirty) {
        await setupMessage.edit(await sss.scrimSetupService.getSetupEmbed(scrim));
        await sss.scrimInternalService.clean(scrim);
    }

    // sss means the last collection was the "I'm Done" collection,
    // So edit the embed to tell them how to confirm.
    if (scrim.collectConfirmationFrom.length) {
        sss.scrimSetupService.prepareConfirmationEmbed(setupMessage);
        await setupMessage.edit(await sss.scrimSetupService.getConfirmationEmbed(scrim));
    }

    // sss means they have confirmed, so prepare to move on to collecting players.
    if (scrim.hasConfirmed.length) {
        // Set the time and make sure we don't need confirmation
        await sss.scrimInternalService.setCreatedTime(scrim);
        await sss.scrimInternalService.clearCollectConfirmationFrom(scrim);

        // Hosted scrims mean the author is not a player
        if (scrim.isHostedByAuthor) {
            await sss.scrimInternalService.removePlayer(
                scrim,
                await sss.playerService.getPlayerByDiscordId(scrim.authorDiscordId)
            );
        }

        // Don't send a new DM, just edit the one we've been using
        (await sss.scrimInternalService.getSetupMessage(scrim))
            ?.edit(await sss.scrimSetupService.getCompleteEmbed(scrim));

        // Save the current settings for next time the author queues
        await sss.scrimManagerService.saveScrimSettings(scrim);

        await sss.set(scrim, ScrimState.CHECK_PLAYERS);
        return;
    }

    // We need more settings.
    // We make it here if we need confirmation, as well.
    await sss.set(scrim, ScrimState.COLLECT_SETTINGS);
};
