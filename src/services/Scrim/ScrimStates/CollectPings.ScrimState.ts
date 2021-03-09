import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {lazyInject} from "../../inversify.config";
import {TYPES} from "../../types";
import {IScrimInternalService} from "../ScrimInternalService";
import {IScrimQueuingService} from "../ScrimQueuingService";
import {IScrimStateService} from "../ScrimStateService";
import {Message} from "discord.js";
import { MultiMessageCollectorHelper, CollectorType } from "../../../bot/helpers/CollectorHelpers";

class CollectPingsScrimState {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    
    collectPings = async (scrim: ScrimInternal): Promise<void> => {
        const queueMessage = await this.sis.getQueueMessage(scrim);
        if (!queueMessage) {
            await this.sss.queueJob(scrim, ScrimState.CANCEL);
            return;
        }

        const pingedUser = await this.sis.getCollectPingsFrom(scrim);
        if (!pingedUser) {
            await this.sss.queueJob(scrim, ScrimState.CANCEL);
            return;
        }

        const pingsMessage = await queueMessage.channel
            .send({
                content: `<@${pingedUser.discordId}>`,
                embed: await this.scrimQueuingService.getGenericEmbed(
                    scrim,
                    "Please send a single message, pinging every player you want to add to sss scrim.",
                    false
                )
            });

        const collector = new MultiMessageCollectorHelper(pingsMessage);
        collector.add(this.sis.collectMessage(scrim, false), {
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
            await this.sss.queueJob(scrim, ScrimState.CHECK_PLAYERS);
        });
        collector.start();
    };

}

const _scrimStateFunc = new CollectPingsScrimState();
export const collectPings = _scrimStateFunc.collectPings.bind(_scrimStateFunc);
