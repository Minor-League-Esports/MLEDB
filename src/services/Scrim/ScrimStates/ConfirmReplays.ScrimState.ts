import {MessageReaction, User} from "discord.js";
import {MultiMessageCollectorHelper, CollectorType} from "../../../bot/helpers/CollectorHelpers";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const confirmReplays = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    if (!scrim.submitterDiscordId) {
        await sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
        return;
    }
    const user = await sss.discordClient.users.fetch(scrim.submitterDiscordId);
    if (!user) {
        await sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
        return;
    }

    const replayMessage = await sss.sis.getReplayMessage(scrim);
    if (replayMessage?.deletable) {
        replayMessage.delete();
    }

    const replayConfirmationMessage = await user.send(
        await sss.scrimPendingService.getReplayConfirmationEmbed(scrim)
    );

    sss.scrimPendingService.setupReplayConfirmationEmbed(replayConfirmationMessage);
    await sss.sis.setReplayMessage(scrim, replayConfirmationMessage);

    const collector = new MultiMessageCollectorHelper(replayConfirmationMessage);
    collector.add(sss.sis.collectReaction(scrim), {
        collectorType: CollectorType.REACTION,
        filter: (reaction: MessageReaction, user: User) => user.id === scrim.submitterDiscordId,
        collectorTarget: replayConfirmationMessage,
        timeout: 3600000, // 1 hour
        max: 1
    });
    collector.finally(async () => {
        await sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
    });
    collector.start();
};
