import { ScrimInternal } from "../../../models/internal/Scrim/Scrim";
import { ScrimState } from "../../../models/internal/Scrim/ScrimState";
import { lazyInject } from "../../inversify.config";
import { Client } from "@typeit/discord";
import { TYPES } from "../../types";
import { IPlayerService } from "../../Player/PlayerService";
import { IScrimCollectorService } from "../ScrimCollectorService";
import { IScrimInternalService } from "../ScrimInternalService";
import { IScrimStateService } from "../ScrimStateService";
import { Snowflake } from "discord.js";
import { ILogService } from "../../Log/LogService";
import { IDiscordEmbedService } from "../../DiscordEmbedService/DiscordEmbedService";
import { IScrimEmbedService } from "../ScrimEmbedService";

class CheckReplaysScrimState {
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.LogService) ls: ILogService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.ScrimStateService) sss: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) sis: IScrimInternalService;
    @lazyInject(TYPES.ScrimEmbedService) ses: IScrimEmbedService;
    @lazyInject(TYPES.ScrimCollectorService)
    scrimCollectorService: IScrimCollectorService;

    checkReplays = async (scrim: ScrimInternal): Promise<void> => {
        // If nothing is collected and we don't have replays, we're waiting for someone to run the command.
        const collected = await this.sis.getCollected(scrim);
        if (!collected.length && !(await this.sis.hasCollectedAllReplays(scrim))) {
            await this.ls.debug("Resetting Replays!", "CHECK_REPLAYS");
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
            return;
        }

        // Upload the replays
        if (!(await this.sis.hasUploadedAllReplays(scrim))) {
            await this.ls.debug(
                "Invalid state, replays should be uploaded before entering the CHECK_REPLAYS state. (1)",
                "CHECK_REPLAYS"
            );
            await this.scrimCollectorService.applyCollectReplays(scrim);
        }

        // If we do not have enough replays, we need to start over.
        if (scrim.replayFilesCollected !== scrim.replayUploadResponses.length) {
            await this.ls.debug(
                "Invalid state, replays should be uploaded before entering the CHECK_REPLAYS state. (2)",
                "CHECK_REPLAYS"
            );
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
            return;
        }

        // If any replays are errored, we need to ask for new replays and restart.
        // Send a message to ping everyone in the scrim asking for replays, and go back to COLLECT_REPLAYS
        let replayErrorMessage = await this.sis.getReplayErrorMessage(scrim);
        const errors = (await this.sis.getReplayUploadResponses(scrim)).filter(
            e => !(e.id && e.location) || (e.error && e.error !== "duplicate replay")
        );
        if (errors.length) {
            if (!replayErrorMessage) {
                replayErrorMessage = await (
                    await this.discordClient.users.fetch(scrim.submitterDiscordId as Snowflake)
                )?.send(
                    await this.des.getGenericEmbed(
                        `${errors.length} uploaded replay files returned errors from Ballchasing.`,
                        "Replay collection has been cancelled, please try again. Feel free to contact the dev team about this error if it persists.",
                        scrim.league
                    )
                );
                await this.ls.debug(
                    `${errors} uploaded replay files returned errors from Ballchasing. Replay collection has been cancelled.\n${JSON.stringify(
                        errors,
                        null,
                        2
                    )}`,
                    "CHECK_REPLAYS"
                );
                await this.sis.setReplayErrorMessage(scrim, replayErrorMessage);
            }

            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
            return;
        }
        if (replayErrorMessage?.deletable) {
            replayErrorMessage.delete();
        }

        // If we got here then all the replays are processed and accounted for.
        // We need to get the data back from ballchasing now.
        // sss step try...catches itself into going back to CHECK_REPLAYS,
        // so if it fails we'll end up right here again.
        if (!(await this.sis.hasDownloadedAllReplays(scrim))) {
            await this.ls.debug("Going to PULL_REPLAYS, not all data available.", "CHECK_REPLAYS");
            await this.sss.queueJob(scrim, ScrimState.PULL_REPLAYS);
            return;
        }

        // Once we've downloaded all the replays, try to parse them.
        // This is separated from downloading because we don't want to endlessly retry parsing.
        if (!scrim.seriesReplays.length) {
            await this.ls.debug("Going to PARSE_REPLAYS.", "CHECK_REPLAYS");
            await this.sss.queueJob(scrim, ScrimState.PARSE_REPLAYS);
            return;
        }

        // Run internal replay verifications before asking for player verification.
        if (!scrim.replaysVerified) {
            await this.ls.debug("Going to VERIFY_REPLAYS", "CHECK_REPLAYS");
            await this.sss.queueJob(scrim, ScrimState.VERIFY_REPLAYS);
            return;
        }

        // If we haven't set ourselves up for confirmation, do so
        // Otherwise, apply that confirmation
        if (scrim.lastState === ScrimState.CONFIRM_REPLAYS) {
            await this.ls.debug("Confirming Replays.", "CHECK_REPLAYS");
            await this.scrimCollectorService.applyConfirmReplays(scrim);
        } else {
            await this.ls.debug("Going to CONFIRM_REPLAYS", "CHECK_REPLAYS");
            const player = await this.playerService.getPlayerByDiscordId(scrim.submitterDiscordId as Snowflake);
            await this.sis.setCollectConfirmationFrom(scrim, [player]);
            await this.sss.queueJob(scrim, ScrimState.CONFIRM_REPLAYS);
            return;
        }

        // If we're back here, that means somebody verified or cancelled.
        // If we got verified, then end it.
        // Otherwise, start the replay process over again.
        if (scrim.hasConfirmed.length) {
            await this.sis.clearCollectConfirmationFrom(scrim);
            await (
                await this.discordClient.users.fetch(scrim.submitterDiscordId as Snowflake)
            )?.send(await this.des.getEmbed(await this.ses.getOptsSavingReplays(scrim)));
            await this.sss.queueJob(scrim, ScrimState.SAVE_SCRIM);
            return;
        } else {
            await this.sis.setResetReplaysReason(scrim, "You cancelled verification.");
            await this.sss.queueJob(scrim, ScrimState.RESET_REPLAYS);
            return;
        }
    };
}

const _scrimStateFunc = new CheckReplaysScrimState();
export const checkReplays = _scrimStateFunc.checkReplays.bind(_scrimStateFunc);
