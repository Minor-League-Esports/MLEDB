import {MessageReaction, User} from "discord.js";
import {MultiMessageCollectorHelper, CollectorType} from "../../../bot/helpers/CollectorHelpers";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const confirmReplays = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    if (!scrim.submitterDiscordId) {
        await sss.set(scrim, ScrimState.RESET_REPLAYS);
        return;
    }
    const user = await sss.discordClient.users.fetch(scrim.submitterDiscordId);
    if (!user) {
        await sss.set(scrim, ScrimState.RESET_REPLAYS);
        return;
    }

    const replayMessage = await sss.scrimInternalService.getReplayMessage(scrim);
    if (replayMessage?.deletable) {
        replayMessage.delete();
    }

    const replayConfirmationMessage = await user.send(
        await sss.scrimPendingService.getReplayConfirmationEmbed(scrim)
    );

    sss.scrimPendingService.setupReplayConfirmationEmbed(replayConfirmationMessage);
    await sss.scrimInternalService.setReplayMessage(scrim, replayConfirmationMessage);

    const collector = new MultiMessageCollectorHelper(replayConfirmationMessage);
    collector.add(sss.scrimInternalService.collectReaction(scrim), {
        collectorType: CollectorType.REACTION,
        filter: (reaction: MessageReaction, user: User) => user.id === scrim.submitterDiscordId,
        collectorTarget: replayConfirmationMessage,
        timeout: 3600000, // 1 hour
        max: 1
    });
    collector.finally(async () => {
        await sss.set(scrim, ScrimState.CHECK_REPLAYS);
    });
    collector.start();
};
