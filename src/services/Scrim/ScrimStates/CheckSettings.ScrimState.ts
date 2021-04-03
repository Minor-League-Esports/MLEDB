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
import {IScrimEmbedService} from "../ScrimEmbedService";
import {IDiscordEmbedService} from "../../DiscordEmbedService/DiscordEmbedService";
import {IDiscordHelperService} from "../../DiscordHelper/DiscordHelperService";
import {IChannelMapService} from "../../ChannelMap/ChannelMapService";
import {IScrimChannelService} from "../ScrimChannelService";
import {League} from "../../../models/db/Enums/League";
import {Message} from "discord.js";
import {IScrimRoleService} from "../ScrimRoleService";

class CheckSettingsScrimState {
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.ChannelMapService) cms: IChannelMapService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @lazyInject(TYPES.ScrimCollectorService) scs: IScrimCollectorService;
    @lazyInject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;
    @lazyInject(TYPES.ScrimRoleService) srs: IScrimRoleService;
    
    checkSettings = async (scrim: ScrimInternal): Promise<void> => {
        // Send the settings message if we haven't already.
        let setupMessage = await this.sis.getSetupMessage(scrim);
        if (!setupMessage) {
            const user = await this.discordClient.users.fetch(scrim.authorDiscordId);
            const safeDm = await this.dhs.safeDm(
                user,
                await this.des.getEmbed(await this.ses.getOptsSetup(scrim)),
                {
                    channel: await this.scrimChannelService.getScrimChannel(scrim.league),
                    message: {
                        content: `${user}`,
                        embed: await this.des.getEmbed(await this.ses.getOptsFailedToDm())
                    }
                }
            );
            if (safeDm.success && safeDm.message) {
                setupMessage = safeDm.message;
                await this.sis.setSetupMessage(scrim, setupMessage);
                this.ses.prepMessageSetup(scrim, setupMessage);
            }
            else {
                if (!safeDm.success && safeDm.message?.deletable) {
                    safeDm.message.delete({timeout: 30000});
                }
                await this.sss.queueJob(scrim, ScrimState.CANCEL);
                return;
            }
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

            // Send the queue message so we can link it to the creator
            // It gets linked automatically in getOptsSetupComplete if it exists

            // If we can find a scrim role, we want to ping it
            // Otherwise just send a regular ol' embed
            let queueMessage: Message;
            const role = await this.srs.getScrimRole(scrim);
            if (role) {
                queueMessage = await (await this.scrimChannelService.getScrimChannel(scrim.isCasual ? League.UNKNOWN : scrim.league))
                    .send(`${role}`, await this.des.getEmbed(await this.ses.getOptsQueuing(scrim)));
            }
            else {
                queueMessage = await (await this.scrimChannelService.getScrimChannel(scrim.isCasual ? League.UNKNOWN : scrim.league))
                    .send(await this.des.getEmbed(await this.ses.getOptsQueuing(scrim)));
            }

            await this.sis.setQueueMessage(scrim, queueMessage);
            this.ses.prepMessageQueuing(scrim, queueMessage);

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
