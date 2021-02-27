import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimStateService} from "../ScrimStateService";

export const done = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    Promise.all([
        sss.scrimInternalService.getSetupMessage(scrim),
        sss.scrimInternalService.getQueueMessage(scrim),
        sss.scrimInternalService.getPendingMessage(scrim),
        sss.scrimInternalService.getReplayMessage(scrim),
        sss.scrimInternalService.getReplayErrorMessage(scrim)
    ]).then(messages => {
        for (const m of messages) {
            if (m?.deletable) {
                m.delete();
            }
        }
    }).catch(async e => {
        await sss.dls.reportException(e, `${scrim.state} ${(await sss.discordClient.users.fetch(scrim.hostDiscordId))?.tag ?? "User not found"} Error while cleaning up messages.`);
    });

    if (scrim.cancelReason) {
        for (const playerDiscordId of scrim.playerDiscordIds) {
            (await sss.discordClient.users.fetch(playerDiscordId))
                ?.send(await sss.scrimQueuingService.getGenericEmbed(scrim, scrim.cancelReason, {
                    title: "Scrim cancelled."
                }));
        }
    }
    else {
        for (const playerDiscordId of scrim.playerDiscordIds) {
            (await sss.discordClient.users.fetch(playerDiscordId))
                ?.send(await sss.scrimQueuingService.getGenericEmbed(scrim, "Scrim completed."));
        }
    }

    await sss.scrimManagerService.purgeScrim(scrim);
};
