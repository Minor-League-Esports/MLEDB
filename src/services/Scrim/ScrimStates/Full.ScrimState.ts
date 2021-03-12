import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { Client } from "@typeit/discord";
import { TYPES } from "../../types";
import { IScrimChannelService } from "../ScrimChannelService";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import {IScrimEmbedService} from "../ScrimEmbedService";
import {IDiscordEmbedService} from "../../DiscordEmbedService/DiscordEmbedService";

class FullScrimState {
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimChannelService) scs: IScrimChannelService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;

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
                ?.send(await this.des.getEmbed(
                    await this.ses.getOptsLobbyInfo(scrim, playerDiscordId)
                ));
        }

        // If sss is casual then we don't care about replays
        // Otherwise we care about replays
        if (scrim.isCasual) {
            await this.sss.queueJob(scrim, ScrimState.DONE);
        } else {
            await this.sis.setBaseScrimPoints(scrim);
            const pendingMessage = await (await this.scs.getPendingChannel(scrim.league))
                .send(await this.des.getEmbed(
                    await this.ses.getOptsPending(scrim)
                ));
            await this.sis.setPendingMessage(scrim, pendingMessage);
            await this.sss.queueJob(scrim, ScrimState.CHECK_REPLAYS);
        }
    };

}

const _scrimStateFunc = new FullScrimState();
export const full = _scrimStateFunc.full.bind(_scrimStateFunc);
