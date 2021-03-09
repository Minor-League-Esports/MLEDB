import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {lazyInject} from "../../inversify.config";
import {TYPES} from "../../types";
import {IScrimInternalService} from "../ScrimInternalService";
import {IScrimPendingService} from "../ScrimPendingService";
import {IScrimQueuingService} from "../ScrimQueuingService";
import {IScrimSetupService} from "../ScrimSetupService";
import {IScrimStateService} from "../ScrimStateService";
import {MessageReaction, User} from "discord.js";
import { MultiMessageCollectorHelper, CollectorType } from "../../../bot/helpers/CollectorHelpers";

class CollectPlayersScrimState {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimSetupService) scrimSetupService: IScrimSetupService;
    @lazyInject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    @lazyInject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;
    
    collectPlayers = async (scrim: ScrimInternal): Promise<void> => {
        const queueMessage = await this.sis.getQueueMessage(scrim);
        if (!queueMessage) {
            await this.sss.queueJob(scrim, ScrimState.CANCEL);
            return;
        }

        const collector = new MultiMessageCollectorHelper(queueMessage);
        collector.add(this.sis.collectReaction(scrim), {
            collectorType: CollectorType.REACTION,
            timeout: 3600000, // 60 minutes
            max: 1,
            filter: (reaction: MessageReaction, user: User) => !user.bot
        });
        collector.finally(async () => {
            await this.sss.queueJob(scrim, ScrimState.CHECK_PLAYERS);
        });
        collector.start();
    };

}

const _scrimStateFunc = new CollectPlayersScrimState();
export const collectPlayers = _scrimStateFunc.collectPlayers.bind(_scrimStateFunc);
