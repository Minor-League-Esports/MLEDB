import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {lazyInject} from "../../inversify.config";
import {TYPES} from "../../types";
import {IScrimInternalService} from "../ScrimInternalService";
import {IScrimStateService} from "../ScrimStateService";
import {Message} from "discord.js";
import { MultiMessageCollectorHelper, CollectorType } from "../../../bot/helpers/CollectorHelpers";
import {IDiscordEmbedService} from "../../DiscordEmbedService/DiscordEmbedService";

class CollectPingsScrimState {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    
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
                embed: await this.des.getGenericEmbed(
                    "Please send a single message, pinging every player you want to add to this scrim.",
                    undefined,
                    scrim.league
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
        collector.onFail(async () => {
            if (pingsMessage.deletable) {
                pingsMessage.delete();
            }
            await this.sis.clearCollected(scrim);
            await this.sis.clearCollectPingsFrom(scrim);
            await this.sss.queueJob(scrim, ScrimState.CHECK_PLAYERS);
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
