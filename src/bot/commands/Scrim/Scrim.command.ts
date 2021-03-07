import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {IScrimManagerService} from "../../../services/Scrim/ScrimManagerService";
import {TYPES} from "../../../services/types";
import {MLECommand} from "../../helpers/MLECommand";
import {IScrimStateService} from "../../../services/Scrim/ScrimStateService";
import {IScrimQueuingService} from "../../../services/Scrim/ScrimQueuingService";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {RateLimitGuard} from "../../guards/RateLimitGuard";
import {ScrimState} from "../../../models/internal/Scrim/ScrimState";
import {CollectorType, MultiMessageCollectorHelper} from "../../helpers/CollectorHelpers";
import {Message} from "discord.js";
import {IScrimCollectorService} from "../../../services/Scrim/ScrimCollectorService";
import {IScrimInternalService} from "../../../services/Scrim/ScrimInternalService";
import {IDiscordEmbedService} from "../../../services/DiscordEmbedService/DiscordEmbedService";

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) scrimInternalService: IScrimInternalService;
    @lazyInject(TYPES.ScrimCollectorService) scrimCollectorService: IScrimCollectorService;
    @lazyInject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    @lazyInject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @lazyInject(TYPES.DiscordEmbedService) des: IDiscordEmbedService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("q")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("queueScrim", 30)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Open a thread to set up a new scrim and enter the queue."
    })
    @MLECommand()
    async queue(command: CommandMessage): Promise<void> {
        const author = command.author;
        if (command.deletable) {
            await command.delete();
        }

        const player = await this.playerService.getPlayerByDiscordId(author.id, true);
        let scrim = await this.scrimManagerService.getScrimBySnowflake(player.discordId);
        if (scrim) {
            await author.send(
                await this.scrimQueuingService.getGenericEmbed(
                    scrim,
                    "You may only join one scrim at a time."
                )
            );
            return;
        }
        else { 
            scrim = new ScrimInternal(
                player,
                await this.scrimManagerService.getScrimSettings(player.discordId)
            );
            await this.scrimStateService.start(scrim);
        }
    }

    @Command("qr")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("queueReplays", 30)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Open a thread to submit replays for your scrim.",
    })
    @MLECommand()
    async queueReplays(command: CommandMessage): Promise<void> {
        const author = command.author;
        if (command.deletable) {
            await command.delete();
        }


        const player = await this.playerService.getPlayerByDiscordId(command.author.id, true);
        const scrim = await this.scrimManagerService.getScrimBySnowflake(player.discordId);
        if (!scrim) {
            await author.send("You are not queued.");
            return;
        }

        switch (scrim.state) {
            case ScrimState.AWAITING_REPLAYS:
                break;
            
            case ScrimState.CHECK_REPLAYS:
            case ScrimState.COLLECT_REPLAYS:
            case ScrimState.CONFIRM_REPLAYS:
                await author.send(
                    await this.scrimQueuingService.getGenericEmbed(
                        scrim,
                        "Somebody is already submitting replays for this your scrim."
                    )
                );
                return;

            case ScrimState.PULL_REPLAYS:
                await author.send(
                    await this.scrimQueuingService.getGenericEmbed(
                        scrim,
                        "Replays for your scrim are currently being processed."
                    )
                );
                return;
            
            default:
                await author.send(
                    await this.scrimQueuingService.getGenericEmbed(
                        scrim,
                        "Your scrim is not ready for replays yet."
                    )
                );
                return;
        }

        const replayMessage = await author.send(
            await this.des.getGenericEmbed(
                "Please post your replays.",
                "Once you have posted all the replays, I will start reacting one by one as I upload them.\nOnce I have reacted to every replay, I will try to download and parse the replays.\nI will DM you again once the replays are ready for verification.",
                scrim.league
            )
        );

        await this.scrimInternalService.setReplayMessage(scrim, replayMessage);
        await this.scrimInternalService.setSubmitter(scrim, player);

        await this.scrimStateService.queueJob(scrim, ScrimState.COLLECT_REPLAYS);

        const collector = new MultiMessageCollectorHelper(replayMessage);
        collector.add(this.scrimInternalService.collectMessage(scrim), {
            collectorType: CollectorType.MESSAGE,
            filter: (m: Message) => m.author.id === player.discordId && m.attachments.size > 0,
            timeout: 90000, // 90 seconds
            max: scrim.numGames
        });
        collector.finally(async () => {
            await this.scrimStateService.queueJob(scrim, ScrimState.CHECK_REPLAYS);
        });
        collector.start();
    }

    @Command("qReset")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "Purge a specific scrim, by pinged user.",
    })
    @MLECommand()
    async queueReset(command: CommandMessage): Promise<void> {
        const member = command.mentions.users?.first();
        if (!member) { 
            await command.reply("You must ping someone.");
            return;
        }
        const player = await this.playerService.getPlayerByDiscordId(member.id, true);
        if (!player) { 
            await command.reply("Player not found.");
            return;
        }
        const scrim = await this.scrimManagerService.getScrimBySnowflake(player.discordId);
        if (!scrim) {
            await command.reply("Player not queued.");
            return;
        }

        await this.scrimInternalService.setCancelReason(scrim, "A developer cancelled this scrim.");
        await this.scrimStateService.queueJob(scrim, ScrimState.CANCEL);
    }
}