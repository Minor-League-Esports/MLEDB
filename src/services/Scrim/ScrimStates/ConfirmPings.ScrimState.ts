import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { TYPES } from "../../types";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";
import { MessageReaction, User } from "discord.js";
import { MultiMessageCollectorHelper, CollectorType } from "../../../bot/helpers/CollectorHelpers";
import { Player } from "../../../models/db/Player/Player.type";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import { IDiscordEmbedService } from "../../DiscordEmbedService/DiscordEmbedService";
import { IScrimEmbedService } from "../ScrimEmbedService";

class ConfirmPingsScrimState {
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;

    confirmPings = async (scrim: ScrimInternal): Promise<void> => {
        const pingsMessage = await this.sis.getPingsMessage(scrim);
        if (!pingsMessage) {
            await this.sss.queueJob(scrim, ScrimState.CANCEL);
            return;
        }

        const confirmationMessage = await pingsMessage.channel.send(
            await this.des.getEmbed(await this.ses.getOptsQueuingConfirmPings(scrim))
        );
        this.ses.prepMessageQueuingConfirmPings(confirmationMessage);
        const collectFrom = (await this.sis.getCollectConfirmationFrom(scrim)) as Array<Player>;

        const collector = new MultiMessageCollectorHelper(confirmationMessage);
        collector.add(this.sis.collectReaction(scrim), {
            collectorType: CollectorType.REACTION,
            collectorTarget: confirmationMessage,
            timeout: 30000, // 30 seconds
            max: collectFrom.length,
            filter: (reaction: MessageReaction, user: User) => collectFrom.map(e => e.discordId).includes(user.id),
        });
        collector.finally(async () => {
            if (pingsMessage.deletable) {
                pingsMessage.delete();
            }
            if (confirmationMessage.deletable) {
                confirmationMessage.delete();
            }
            await this.sss.queueJob(scrim, ScrimState.CHECK_PLAYERS);
        });
        collector.start();
    };
}

const _scrimStateFunc = new ConfirmPingsScrimState();
export const confirmPings = _scrimStateFunc.confirmPings.bind(_scrimStateFunc);
