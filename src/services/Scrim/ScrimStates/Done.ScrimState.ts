import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { lazyInject } from "../../inversify.config";
import { ILogService } from "../../Log/LogService";
import { Client } from "@typeit/discord";
import { TYPES } from "../../types";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimManagerService } from "../ScrimManagerService";
import { IDiscordEmbedService } from "../../DiscordEmbedService/DiscordEmbedService";
import { IScrimEmbedService } from "../ScrimEmbedService";
import { IDiscordHelperService } from "../../DiscordHelper/DiscordHelperService";

class DoneScrimState {
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimManagerService) sms: IScrimManagerService;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;

    done = async (scrim: ScrimInternal): Promise<void> => {
        // Purge the scrim from redis before we try to clean up
        // This way if there are any errors for some reason, we've at least killed the scrim entirely
        const isPurged = await this.sms.purgeScrim(scrim);
        if (!isPurged) {
            await this.ls.reportException(new Error("Failed To Purge Scrim"), "Error while purging scrim");
        } else {
            Promise.all([
                this.sis.getSetupMessage(scrim),
                this.sis.getQueueMessage(scrim),
                this.sis.getPendingMessage(scrim),
                this.sis.getReplayMessage(scrim),
                this.sis.getReplayErrorMessage(scrim),
            ])
                .then(messages => {
                    for (const m of messages) {
                        if (m?.deletable) {
                            m.delete();
                        }
                    }
                })
                .catch(async e => {
                    await this.ls.debug(
                        e?.message,
                        `${scrim.state} ${
                            (await this.discordClient.users.fetch(scrim.hostDiscordId))?.tag ?? "User not found"
                        } Error while cleaning up messages.`
                    );
                });

            // If the scrim is hosted, we need to add the host to the mailing list
            const toSend = [...scrim.playerDiscordIds];
            if (scrim.isHostedByAuthor) {
                toSend.push(scrim.hostDiscordId);
            }

            if (scrim.cancelReason) {
                for (const discordId of toSend) {
                    const user = await this.discordClient.users.fetch(discordId);
                    const embed = await this.des.getGenericEmbed("Scrim cancelled.", scrim.cancelReason, scrim.league);
                    await this.dhs.safeDm(user, embed);
                }
            } else {
                for (const discordId of toSend) {
                    (await this.discordClient.users.fetch(discordId))?.send(
                        await this.des.getEmbed(await this.ses.getOptsQueuingWithTitle(scrim, "Scrim completed."))
                    );
                }
            }
        }
    };
}

const _scrimStateFunc = new DoneScrimState();
export const done = _scrimStateFunc.done.bind(_scrimStateFunc);
