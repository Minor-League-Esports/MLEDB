import {Command, CommandMessage, Guard, Infos} from "@typeit/discord";
import {ScrimInternal} from "../../../models/internal/Scrim/Scrim";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {IScrimManagerService} from "../../../services/Scrim/ScrimManagerService";
import {TYPES} from "../../../services/types";
import {MLECommand} from "../../helpers/MLECommand";
import {IScrimStateService} from "../../../services/Scrim/ScrimStateService";
import {IScrimQueuingService} from "../../../services/Scrim/ScrimQueuingService";
import {IScrimInternalService} from "../../../services/Scrim/ScrimInternalService";
import {IScrimCollectorService} from "../../../services/Scrim/ScrimCollectorService";
import {AuthenticationTier} from "../../../models/db/Enums/AuthenticationTier";
import {AuthenticationGuard} from "../../guards/AuthenticationGuard";
import {RequestContextGuard} from "../../guards/RequestContextGuard";
import {RateLimitGuard} from "../../guards/RateLimitGuard";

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
        RateLimitGuard("queueScrim", 30000)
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

    @Command("killscrimbydiscordid :id")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO) // TODO: this needs to be LO
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Kill a scrim by discordId. Not recommended unless the results of this scrim don't matter.",
    })
    @MLECommand()
    async killScrims(command: CommandMessage): Promise<void> {
        if (command.deletable) {
            command.delete();
        }
        if (!command.args["id"]) {
            command.reply("You must provide a discordId.")
                .then(m => {
                    if (m.deletable) {
                        m.delete({timeout: 5000});
                    }
                });
        }

        const scrim = this.scrimManagerService.getScrimBySnowflake(command.args["id"]);
        if (!scrim) {
            command.reply("Scrim could not be found.")
                .then(m => {
                    if (m.deletable) {
                        m.delete({timeout: 5000});
                    }
                });
        }

        if (await this.scrimManagerService.purgeScrim(command.args["id"])) {
            command.reply("Scrim successfully purged.")
                .then(m => {
                    if (m.deletable) {
                        m.delete({timeout: 5000});
                    }
                });
        }
    }
}