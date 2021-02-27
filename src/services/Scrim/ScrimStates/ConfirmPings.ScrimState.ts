import {MessageReaction, User} from "discord.js";
import {MultiMessageCollectorHelper, CollectorType} from "../../../bot/helpers/CollectorHelpers";
import {Player} from "../../../models/db/Player/Player.type";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const confirmPings = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    const pingsMessage = await sss.sis.getPingsMessage(scrim);
    if (!pingsMessage) {
        await sss.queueJob(scrim, ScrimState.CANCEL);
        return;
    }

    const confirmationMessage = await pingsMessage.channel.send(
        await sss.scrimQueuingService.getConfirmPingsEmbed(scrim)
    );
    sss.scrimQueuingService.setupConfirmPingsEmbed(confirmationMessage);
    const collectFrom = await sss.sis.getCollectConfirmationFrom(scrim) as Array<Player>;

    const collector = new MultiMessageCollectorHelper(confirmationMessage);
    collector.add(sss.sis.collectReaction(scrim), {
        collectorType: CollectorType.REACTION,
        collectorTarget: confirmationMessage,
        timeout: 30000, // 30 seconds
        max: collectFrom.length,
        filter: (reaction: MessageReaction, user: User) => collectFrom.map(e => e.discordId).includes(user.id)
    });
    collector.finally(async () => {
        if (pingsMessage.deletable) {
            pingsMessage.delete();
        }
        if (confirmationMessage.deletable) {
            confirmationMessage.delete();
        }
        await sss.queueJob(scrim, ScrimState.CHECK_PLAYERS);
    });
    collector.start();
};
