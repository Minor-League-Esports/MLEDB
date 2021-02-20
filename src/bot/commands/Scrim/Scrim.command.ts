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

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;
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
        description: "Open a thread to set up a new scrim and enter the queue.",
    })
    @MLECommand()
    async queue(command: CommandMessage): Promise<void> {
        if (command.deletable) {
            await command.delete();
        }

        const player = await this.playerService.getPlayerByDiscordId(command.author.id, true);
        if (await this.scrimManagerService.isQueued(player.discordId)) {
            const scrim = await this.scrimManagerService.getScrimBySnowflake(command.author.id);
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

    @Command("qreplays")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.PLAYER),
        RateLimitGuard("queueScrim", 30)
    )
    @Infos({
        authTier: AuthenticationTier.PLAYER,
        description: "Open a thread to submit replays for your scrim.",
    })
    @MLECommand()
    async queueReplays(command: CommandMessage): Promise<void> {
        if (command.deletable) {
            await command.delete();
        }

        const player = await this.playerService.getPlayerByDiscordId(command.author.id, true);
        if (!(await this.scrimManagerService.isQueued(player.discordId))) {
            const scrim = await this.scrimManagerService.getScrimBySnowflake(command.author.id);
            await command.author.send(
                await this.scrimQueuingService.getGenericEmbed(
                    scrim,
                    "You are not in a scrim right now.",
                    false
                )
            );
            return;
        }

        const scrim = await this.scrimManagerService.getScrimBySnowflake(command.author.id);
        if (scrim.state !== ScrimState.AWAITING_REPLAYS) {
            await command.author.send(
                await this.scrimQueuingService.getGenericEmbed(
                    scrim,
                    "Your scrim is not awaiting replays, you cannot submit replays."
                )
            );
        }

        // somehow get replays
        this.scrimStateService.start(scrim, ScrimState.DONE);
    }
}