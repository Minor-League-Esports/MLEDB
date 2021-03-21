import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import { lazyInject } from "../../inversify.config";
import { TYPES } from "../../types";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";
import { MessageReaction, User } from "discord.js";
import { MultiMessageCollectorHelper, CollectorType } from "../../../bot/helpers/CollectorHelpers";

class CollectSettingsScrimState {
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    
    collectSettings = async (scrim: ScrimInternal): Promise<void> => {
        const setupMessage = await this.sis.getSetupMessage(scrim);
        if (!setupMessage) {
            await this.sss.queueJob(scrim, ScrimState.CANCEL);
            return;
        }

        const collector = new MultiMessageCollectorHelper(setupMessage);
        collector.add(this.sis.collectReaction(scrim), {
            collectorType: CollectorType.REACTION,
            timeout: 1000 * 60 * 0.5, // 5 minutes
            max: 1,
            filter: (reaction: MessageReaction, user: User) => !user.bot
        });
        collector.finally(async () => {
            if (!scrim.collected.length) {
                await this.sis.setCancelReason(scrim, "Timed out while collecting scrim settings.");
                await this.sss.queueJob(scrim, ScrimState.CANCEL);
            }
            else {
                await this.sss.queueJob(scrim, ScrimState.CHECK_SETTINGS);
            }
        });
        collector.start();
    };
}

const _scrimStateFunc = new CollectSettingsScrimState();
export const collectSettings = _scrimStateFunc.collectSettings.bind(_scrimStateFunc);
