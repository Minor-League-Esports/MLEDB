import {Message} from "discord.js";
import {MultiMessageCollectorHelper, CollectorType} from "../../../bot/helpers/CollectorHelpers";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {ScrimStateService} from "../ScrimStateService";

export const collectPings = async (sss: ScrimStateService, scrim: ScrimInternal): Promise<void> => {
    const queueMessage = await sss.scrimInternalService.getQueueMessage(scrim);
    if (!queueMessage) {
        await sss.set(scrim, ScrimState.CANCEL);
        return;
    }

    const pingedUser = await sss.scrimInternalService.getCollectPingsFrom(scrim);
    if (!pingedUser) {
        await sss.set(scrim, ScrimState.CANCEL);
        return;
    }

    const pingsMessage = await queueMessage.channel
        .send({
            content: `<@${pingedUser.discordId}>`,
            embed: await sss.scrimQueuingService.getGenericEmbed(
                scrim,
                "Please send a single message, pinging every player you want to add to sss scrim.",
                false
            )
        });

    const collector = new MultiMessageCollectorHelper(pingsMessage);
    collector.add(sss.scrimInternalService.collectMessage(scrim, false), {
        collectorType: CollectorType.MESSAGE,
        collectorTarget: pingsMessage,
        timeout: 30000, // 30 seconds
        max: 1,
        filter: (m: Message) => m.author.id === pingedUser.discordId,
    });
    collector.finally(async () => {
        if (pingsMessage.deletable) {
            pingsMessage.delete();
        }
        await sss.set(scrim, ScrimState.CHECK_PLAYERS);
    });
    collector.start();
};
