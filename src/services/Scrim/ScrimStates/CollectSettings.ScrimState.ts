import {MessageReaction, User} from "discord.js";
import {MultiMessageCollectorHelper, CollectorType} from "../../../bot/helpers/CollectorHelpers";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const collectSettings = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    const setupMessage = await sss.sis.getSetupMessage(scrim);
    if (!setupMessage) {
        await sss.queueJob(scrim, ScrimState.CANCEL);
        return;
    }

    const collector = new MultiMessageCollectorHelper(setupMessage);
    collector.add(sss.sis.collectReaction(scrim), {
        collectorType: CollectorType.REACTION,
        timeout: 900000, // 15 minutes
        max: 1,
        filter: (reaction: MessageReaction, user: User) => !user.bot
    });
    collector.finally(async () => {
        await sss.queueJob(scrim, ScrimState.CHECK_SETTINGS);
    });
    collector.start();
};
