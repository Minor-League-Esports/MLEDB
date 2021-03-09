import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {lazyInject} from "../../inversify.config";
import {Client} from "@typeit/discord";
import {TYPES} from "../../types";
import {IPlayerService} from "../../Player/PlayerService";
import {IScrimCollectorService} from "../ScrimCollectorService";
import {IScrimInternalService} from "../ScrimInternalService";
import {IScrimManagerService} from "../ScrimManagerService";
import {IScrimStateService} from "../ScrimStateService";
import {Message} from "discord.js";
import {IScrimEmbedService} from "../ScrimEmbedService";
import {IDiscordEmbedService} from "../../DiscordEmbedService/DiscordEmbedService";

class CheckSettingsScrimState {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @lazyInject(TYPES.ScrimCollectorService) scs: IScrimCollectorService;
    
    checkSettings = async (scrim: ScrimInternal): Promise<void> => {
        // Send the settings message if we haven't already.
        let setupMessage = await this.sis.getSetupMessage(scrim);
        if (!setupMessage) {
            setupMessage = await (await this.discordClient.users.fetch(scrim.authorDiscordId))
                ?.send(await this.des.getEmbed(await this.ses.getOptsSetup(scrim))) as Message;
            await this.sis.setSetupMessage(scrim, setupMessage);
            this.ses.prepMessageSetup(scrim, setupMessage);
        }

        // Check if we have a collected reaction, and apply the relevant setting.
        for (const col of await this.sis.getCollected(scrim)) {
            if (col.emoji && col.user) {
                await this.scs.applyCollectSettings(scrim);
            }
        }

        // Check to see if applying collections requires cancellation.
        if (scrim.cancelReason) {
            await this.sss.queueJob(scrim, ScrimState.CANCEL);
            return;
        }

        // Update the settings message if necessary.
        if (scrim.isDirty) {
            await setupMessage.edit(await this.des.getEmbed(await this.ses.getOptsSetup(scrim)));
            await this.sis.clean(scrim);
        }

        // sss means the last collection was the "I'm Done" collection,
        // So edit the embed to tell them how to confirm.
        if (scrim.collectConfirmationFrom.length) {
            this.ses.prepMessageSetupConfirm(setupMessage);
            await setupMessage.edit(await this.des.getEmbed(await this.ses.getOptsSetupConfirm(scrim)));
        }

        // sss means they have confirmed, so prepare to move on to collecting players.
        if (scrim.hasConfirmed.length) {
            // Set the time and make sure we don't need confirmation
            await this.sis.setCreatedTime(scrim);
            await this.sis.clearCollectConfirmationFrom(scrim);

            // Hosted scrims mean the author is not a player
            if (scrim.isHostedByAuthor) {
                await this.sis.removePlayer(
                    scrim,
                    await this.playerService.getPlayerByDiscordId(scrim.authorDiscordId)
                );
            }

            // Don't send a new DM, just edit the one we've been using
            (await this.sis.getSetupMessage(scrim))
                ?.edit(await this.des.getEmbed(await this.ses.getOptsSetupComplete(scrim)));

            // Save the current settings for next time the author queues
            await this.sms.saveScrimSettings(scrim);

            await this.sss.queueJob(scrim, ScrimState.CHECK_PLAYERS);
            return;
        }

        // We need more settings.
        // We make it here if we need confirmation, as well.
        await this.sss.queueJob(scrim, ScrimState.COLLECT_SETTINGS);
    };
}

const _scrimStateFunc = new CheckSettingsScrimState();
export const checkSettings = _scrimStateFunc.checkSettings.bind(_scrimStateFunc);
