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

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) scrimInternalService: IScrimInternalService;
    @lazyInject(TYPES.ScrimCollectorService) scrimCollectorService: IScrimCollectorService;
    @lazyInject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    @lazyInject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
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
        if (command.deletable) {
            await command.delete();
        }

        const player = await this.playerService.getPlayerByDiscordId(command.author.id, true);
        if (await this.scrimManagerService.isQueued(player.discordId)) {
            await this.scrimStateService.scrimQueuePromise;
            const jobId = await this.scrimManagerService.getScrimJobIdBySnowflake(player.discordId);
            const job = await this.scrimStateService.scrimQueue.queue.getJob(jobId);
            const scrim = job?.data;
            await command.author.send(
                await this.scrimQueuingService.getGenericEmbed(
                    scrim,
                    "You may only join one scrim at a time.",
                    false
                )
            );
            return;
        }

        const scrim = new ScrimInternal(
            player,
            await this.scrimManagerService.getScrimSettings(player.discordId)
        );
        await this.scrimStateService.start(scrim);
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
        const player = await this.playerService.getPlayerByDiscordId(command.author.id, true);
        if (!(await this.scrimManagerService.isQueued(player.discordId))) {
            await this.scrimStateService.scrimQueuePromise;
            const jobId = await this.scrimManagerService.getScrimJobIdBySnowflake(player.discordId);
            const job = await this.scrimStateService.scrimQueue.queue.getJob(jobId);
            const scrim = job?.data;
            await command.author.send(
                await this.scrimQueuingService.getGenericEmbed(
                    scrim,
                    "You are not in a scrim right now.",
                    false
                )
            );
            return;
        }

        await this.scrimStateService.scrimQueuePromise;
        const jobId = await this.scrimManagerService.getScrimJobIdBySnowflake(player.discordId);
        const job = await this.scrimStateService.scrimQueue.queue.getJob(jobId);
        const scrim = job?.data;
        switch (scrim.state) {
            case ScrimState.AWAITING_REPLAYS:
                break;
            
            case ScrimState.CHECK_REPLAYS:
            case ScrimState.COLLECT_REPLAYS:
            case ScrimState.CONFIRM_REPLAYS:
                await command.author.send(
                    await this.scrimQueuingService.getGenericEmbed(
                        scrim,
                        "Somebody is already submitting replays for this your scrim."
                    )
                );
                return;

            case ScrimState.PULL_REPLAYS:
                await command.author.send(
                    await this.scrimQueuingService.getGenericEmbed(
                        scrim,
                        "Replays for your scrim are currently being processed by Ballchasing."
                    )
                );
                return;
            
            default:
                await command.author.send(
                    await this.scrimQueuingService.getGenericEmbed(
                        scrim,
                        "Your scrim is not ready for replays yet."
                    )
                );
                return;
        }

        const replayMessage = await command.author.send(
            await this.scrimQueuingService.getGenericEmbed(
                scrim,
                "Please post your replays, I will react to them when upload them."
            )
        );
        if (command.deletable) {
            await command.delete();
        }

        await this.scrimInternalService.setReplayMessage(scrim, replayMessage);
        await this.scrimInternalService.setSubmitter(scrim, player);

        await this.scrimStateService.set(scrim, ScrimState.COLLECT_REPLAYS);

        const collector = new MultiMessageCollectorHelper(replayMessage);
        collector.add(this.scrimCollectorService.collectMessage(scrim), {
            collectorType: CollectorType.MESSAGE,
            filter: (m: Message) => m.author.id === player.discordId && m.attachments.size > 0,
            timeout: 30000, // 30 seconds
            max: scrim.numGames
        });
        collector.finally(async () => {
            await this.scrimStateService.set(scrim, ScrimState.CHECK_REPLAYS);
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
        const member = command.mentions.members?.first();
        if (!member) { 
            await command.reply("You must ping someone.");
            return;
        }
        const player = await this.playerService.getPlayerByDiscordId(member.id, true);
        if (!player) { 
            await command.reply("Player not found.");
            return;
        }
        if (!(await this.scrimManagerService.isQueued(player.discordId))) {
            await command.reply("Player not queued.");
            return;
        }

        await this.scrimStateService.scrimQueuePromise;

        console.log("||||||||||||||||||||||||||||||||");
        console.log("||||||||||||||||||||||||||||||||");
        console.log("||||||||||||||||||||||||||||||||");
        console.log(await this.scrimStateService.scrimQueue.queue.getJobs(this.scrimStateService.scrimQueue.jobType));

        console.log("||||||||||||||||||||||||||||||||");
        console.log("||||||||||||||||||||||||||||||||");
        console.log("||||||||||||||||||||||||||||||||");
        
        const jobId = await this.scrimManagerService.getScrimJobIdBySnowflake(player.discordId);
        const job = await this.scrimStateService.scrimQueue.queue.getJob(jobId);
        if (job) {
            await job.moveToFailed(new Error("A developer cancelled this scrim."), job.id as string);
            await command.channel.send(await this.scrimQueuingService.getGenericEmbed(job.data, "You have purged this scrim."));
        }
        else { 
            await command.reply("Scrim not found.");
        }
    }
}