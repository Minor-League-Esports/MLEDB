import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import { lazyInject } from "../../inversify.config";
import { TYPES } from "../../types";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";
import { MessageReaction, User } from "discord.js";
import { MultiMessageCollectorHelper, CollectorType } from "../../../bot/helpers/CollectorHelpers";

class CollectPlayersScrimState {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;

    collectPlayers = async (scrim: ScrimInternal): Promise<void> => {
        const queueMessage = await this.sis.getQueueMessage(scrim);
        if (!queueMessage) {
            await this.sss.queueJob(scrim, ScrimState.CANCEL);
            return;
        }

        const collector = new MultiMessageCollectorHelper(queueMessage);
        collector.add(this.sis.collectReaction(scrim), {
            collectorType: CollectorType.REACTION,
            timeout: 1000 * 60 * 40, // 40 minutes
            max: 1,
            filter: (reaction: MessageReaction, user: User) => !user.bot,
        });
        collector.finally(async () => {
            if (!scrim.collected.length) {
                await this.sis.setCancelReason(
                    scrim,
                    "Timed out while waiting for players to join.\nPlease feel free to re-queue."
                );
                await this.sss.queueJob(scrim, ScrimState.CANCEL);
            } else {
                await this.sss.queueJob(scrim, ScrimState.CHECK_PLAYERS);
            }
        });
        collector.start();
    };
}

const _scrimStateFunc = new CollectPlayersScrimState();
export const collectPlayers = _scrimStateFunc.collectPlayers.bind(_scrimStateFunc);
