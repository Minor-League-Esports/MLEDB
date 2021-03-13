import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { Client } from "@typeit/discord";
import { TYPES } from "../../types";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";
import { MessageReaction, User } from "discord.js";
import { MultiMessageCollectorHelper, CollectorType } from "../../../bot/helpers/CollectorHelpers";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import {IScrimEmbedService} from "../ScrimEmbedService";
import {IDiscordEmbedService} from "../../DiscordEmbedService/DiscordEmbedService";

class ConfirmReplaysScrimState {
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;

    confirmReplays = async (scrim: ScrimInternal): Promise<void> => {
        if (!scrim.submitterDiscordId) {
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
            return;
        }
        const user = await this.discordClient.users.fetch(scrim.submitterDiscordId);
        if (!user) {
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
            return;
        }

        const replayMessage = await this.sis.getReplayMessage(scrim);
        if (replayMessage?.deletable) {
            replayMessage.delete();
        }

        const replayConfirmationMessage =
            await user.send(await this.des.getEmbed(
                await this.ses.getOptsPendingReplayConfirm(scrim)
            ));

        this.ses.prepMessagePendingReplayConfirm(replayConfirmationMessage);
        await this.sis.setReplayMessage(scrim, replayConfirmationMessage);

        const collector = new MultiMessageCollectorHelper(replayConfirmationMessage);
        collector.add(this.sis.collectReaction(scrim), {
            collectorType: CollectorType.REACTION,
            filter: (reaction: MessageReaction, user: User) => user.id === scrim.submitterDiscordId,
            collectorTarget: replayConfirmationMessage,
            timeout: 3600000, // 1 hour
            max: 1
        });
        collector.finally(async () => {
            await this.sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
        });
        collector.start();
    };

}

const _scrimStateFunc = new ConfirmReplaysScrimState();
export const confirmReplays = _scrimStateFunc.confirmReplays.bind(_scrimStateFunc);
