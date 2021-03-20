import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {lazyInject} from "../../inversify.config";
import {TYPES} from "../../types";
import {IScrimChannelService} from "../ScrimChannelService";
import {IScrimCollectorService} from "../ScrimCollectorService";
import {IScrimInternalService} from "../ScrimInternalService";
import {IScrimStateService} from "../ScrimStateService";
import {League} from "../../../models/db/Enums/League";
import {IScrimEmbedService} from "../ScrimEmbedService";
import {IDiscordEmbedService} from "../../DiscordEmbedService/DiscordEmbedService";
import {IScrimRoleService} from "../ScrimRoleService";

class CheckPlayersScrimState {
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimCollectorService) scrimCollectorService: IScrimCollectorService;
    @lazyInject(TYPES.ScrimRoleService) srs: IScrimRoleService;
    @lazyInject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;

    checkPlayers = async (scrim: ScrimInternal): Promise<void> => {
        // We need to prep the queue message if it doesn't exist
        let queueMessage = await this.sis.getQueueMessage(scrim);
        if (!queueMessage) {
            // If we can find a scrim role, we want to ping it
            // Otherwise just send a regular ol' embed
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
        }

        // Check if we have any collections, and apply relevant settings.
        const collected = await this.sis.getCollected(scrim);
        if (collected.length) {
            switch (scrim.lastState) {
                case ScrimState.CONFIRM_PINGS:
                    await this.scrimCollectorService.applyConfirmPings(scrim);
                    break;

                case ScrimState.COLLECT_PINGS:
                    await this.scrimCollectorService.applyCollectPings(scrim);
                    break;

                case ScrimState.COLLECT_PLAYERS:
                    await this.scrimCollectorService.applyCollectPlayer(scrim);
                    break;
            }
        }

        // Check to see if applying collections requires cancellation.
        if (scrim.cancelReason) {
            await this.sss.queueJob(scrim, ScrimState.CANCEL);
            return;
        }

        // Get confirmation if we already have the pings, otherwise get the pings.
        // getCollectConfirmationFrom clears both of these fields when it's done.
        if (await this.sis.getCollectPingsFrom(scrim)) {
            await this.sis.getCollectConfirmationFrom(scrim)
                ? await this.sss.queueJob(scrim, ScrimState.CONFIRM_PINGS)
                : await this.sss.queueJob(scrim, ScrimState.COLLECT_PINGS);
            return;
        }

        // Update the queue message if necessary.
        if (scrim.isDirty) {
            // we're not editing the message to have the role ping because it won't matter after the initial post
            // you only get pinged one time regardless
            // Added bonus: Fresh scrims will have the ping highlight, might look nice panShrug
            await queueMessage.edit(await this.des.getEmbed(await this.ses.getOptsQueuing(scrim)));
            await this.sis.clean(scrim);
        }

        // We only care about the scrim being empty if we're not hosted
        if (!scrim.isHostedByAuthor &&
            await this.sis.isEmpty(scrim)) {
            await this.sss.queueJob(scrim, ScrimState.EMPTY);
            return;
        }

        // We need to reset the host if they left
        // We could also do sss in the following if statement to save some checks,
        // but I do it here because we don't know if other things case about having a working host.
        await this.sis.setRandomHostIfNeeded(scrim);

        // If we're full, move on.
        if (await this.sis.isFull(scrim)) {
            await this.sis.clearCollectConfirmationFrom(scrim);
            await this.sis.clearCollectPingsFrom(scrim);
            await this.sss.queueJob(scrim, ScrimState.FULL);
            return;
        }

        // lastReactor gets set whenever someone joins or leaves,
        // If lastReactor is not set when we reach sss, that means the
        // COLLECT_PLAYERS collector timed out, and we want to cancel
        if (scrim.lastReactor) {
            await this.sis.clearLastReactor(scrim);
            await this.sss.queueJob(scrim, ScrimState.COLLECT_PLAYERS);
            return;
        }

        // If we're here, that means the collector timed out and ran .finally()
        // Since it timed out, we stop.
        await this.sis.setCancelReason(scrim, "Your scrim timed out while waiting for players to join.");
        await this.sss.queueJob(scrim, ScrimState.CANCEL);
    };

}

const _scrimStateFunc = new CheckPlayersScrimState();
export const checkPlayers = _scrimStateFunc.checkPlayers.bind(_scrimStateFunc);
