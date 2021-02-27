import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const full = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    // Delete the player collection message
    const queueMessage = await sss.sis.getQueueMessage(scrim);
    if (queueMessage?.deletable) {
        queueMessage.delete();
    }

    // We use sss later
    await sss.sis.clearLastReactor(scrim);

    // Generate teams and game order
    await sss.sis.generateTeams(scrim);
    await sss.sis.generateGameOrder(scrim);

    // send every player the lobby info DM
    // the embed getter parses who gets the "lobby creator" field
    await sss.sis.generateLobbyInfo(scrim);
    for (const playerDiscordId of scrim.playerDiscordIds) {
        (await sss.discordClient.users.fetch(playerDiscordId))
            ?.send(await sss.scrimPendingService.getLobbyInfoEmbed(scrim, playerDiscordId));
    }

    // If sss is casual then we don't care about replays
    // Otherwise we care about replays
    if (scrim.isCasual) {
        await sss.queueJob(scrim, ScrimState.DONE);
    } else {
        const pendingMessage = await (await sss.scrimChannelService.getPendingChannel(scrim.league))
            .send(await sss.scrimPendingService.getPendingEmbed(scrim));
        await sss.sis.setPendingMessage(scrim, pendingMessage);
        await sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
    }
};
