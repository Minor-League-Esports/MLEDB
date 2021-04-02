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
import {IDiscordHelperService, QuickConfirmationOpts} from "../../DiscordHelper/DiscordHelperService";
import {IScrimManagerService} from "../ScrimManagerService";
import {Player} from "../../../models/db/Player/Player.type";

class FullScrimState {
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @lazyInject(TYPES.ScrimChannelService) scs: IScrimChannelService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;

    full = async (scrim: ScrimInternal): Promise<void> => {
        // Delete the player collection message
        const queueMessage = await this.sis.getQueueMessage(scrim);
        if (queueMessage?.deletable) {
            queueMessage.delete();
        }

        // Generate teams and game order
        await this.sis.generateTeams(scrim);
        await this.sis.generateGameOrder(scrim);

        // If this is comp, ask players to check in
        // Await every player checking in before proceeding.
        // Anyone who fails to check in gets scrim banned for 12 hours.
        if (!scrim.isCasual) {
            // We only need lobby info for comp matches
            await this.sis.generateLobbyInfo(scrim);

            const players = await this.sis.getPlayers(scrim);
            await this.sis.setCollectConfirmationFrom(scrim, players);
            const qcOpts = async (player: Player): Promise<QuickConfirmationOpts> => {
                return {
                    timeout: 1000 * 60 * 10, // 10 minutes
                    init: {
                        message: await this.des.getEmbed(await this.ses.getOptsQueuePoppedInit(scrim))
                    },
                    onConfirm: {
                        message: await this.des.getEmbed(await this.ses.getOptsQueuePoppedConfirm(scrim)),
                        callback: async () => {
                            await this.sis.collectConfirmation(scrim, player);
                        }
                    },
                    onCancel: {
                        message: await this.des.getEmbed(await this.ses.getOptsQueuePoppedCancel(scrim))
                    },
                    onTimeOut: {
                        message: await this.des.getEmbed(await this.ses.getOptsQueuePoppedTimeOut(scrim))
                    }
                };
            };

            // send the lobby info to the host
            if (scrim.isHostedByAuthor) {
                const playerUser = this.discordClient.users.cache.get((await this.sis.getHost(scrim)).discordId);
                if (playerUser) {
                    await this.dhs.safeDm(
                        playerUser,
                        await this.des.getGenericEmbed(
                            "Your hosted scrim has popped.",
                            "Currently waiting for all players to check in.\nHere's your scrim's lobby info message so you can get set up while we wait.\n\n**Please note:** If someone fails to check in, this scrim will be cancelled.",
                            scrim.league
                        )
                    );

                    await this.dhs.safeDm(
                        playerUser,
                        await this.des.getEmbed(
                            await this.ses.getOptsLobbyInfo(scrim, playerUser.id)
                        )
                    );
                }
            }

            const confirmations: Array<Promise<boolean>> = [];
            for (const player of players) {
                confirmations.push(this.dhs.getQuickConfirmation(player, await qcOpts(player)));
            }

            await Promise.all(confirmations);

            if (scrim.collectConfirmationFrom.length) {
                for (const pId of scrim.collectConfirmationFrom) {
                    await this.sms.setQueueBanAndInc(pId, {
                        length: 60 * 60 * 12, // always 12 hours for missing a check in
                        reason: "Auto-ban for missing check in on a popped queue."
                    });
                }
                await this.sis.setCancelReason(scrim, "One or more players failed to check in to this scrim.");
                await this.sss.queueJob(scrim, ScrimState.CANCEL);
                return;
            }
        }

        // send every player the lobby info DM
        // the embed getter parses who gets the "lobby creator" field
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
