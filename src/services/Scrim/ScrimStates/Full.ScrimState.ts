import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { Client } from "@typeit/discord";
import { TYPES } from "../../types";
import { IScrimChannelService } from "../ScrimChannelService";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimPendingService } from "../ScrimPendingService";
import { IScrimStateService } from "../ScrimStateService";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";

class FullScrimState {
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;
    @lazyInject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;

    full = async (scrim: ScrimInternal): Promise<void> => {
        // Delete the player collection message
        const queueMessage = await this.sis.getQueueMessage(scrim);
        if (queueMessage?.deletable) {
            queueMessage.delete();
        }

        // We use sss later
        await this.sis.clearLastReactor(scrim);

        // Generate teams and game order
        await this.sis.generateTeams(scrim);
        await this.sis.generateGameOrder(scrim);

        // send every player the lobby info DM
        // the embed getter parses who gets the "lobby creator" field
        await this.sis.generateLobbyInfo(scrim);
        for (const playerDiscordId of scrim.playerDiscordIds) {
            (await this.discordClient.users.fetch(playerDiscordId))
                ?.send(await this.scrimPendingService.getLobbyInfoEmbed(scrim, playerDiscordId));
        }

        // If sss is casual then we don't care about replays
        // Otherwise we care about replays
        if (scrim.isCasual) {
            await this.sss.queueJob(scrim, ScrimState.DONE);
        } else {
            const pendingMessage = await (await this.scrimChannelService.getPendingChannel(scrim.league))
                .send(await this.scrimPendingService.getPendingEmbed(scrim));
            await this.sis.setPendingMessage(scrim, pendingMessage);
            await this.sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
        }
    };

}

const _scrimStateFunc = new FullScrimState();
export const full = _scrimStateFunc.full.bind(_scrimStateFunc);
