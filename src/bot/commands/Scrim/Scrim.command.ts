import {Command, CommandMessage} from "@typeit/discord";
import {Scrim} from "../../../models/internal/Scrim/Scrim";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {IScrimManagerService} from "../../../services/Scrim/ScrimManagerService";
import {TYPES} from "../../../services/types";
import {MLECommand} from "../../helpers/MLECommand";
import {IScrimStateService} from "../../../services/Scrim/ScrimStateService";
import {IScrimQueuingService} from "../../../services/Scrim/ScrimQueuingService";
import {IScrimInternalService} from "../../../services/Scrim/ScrimInternalService";

/**
 * /services/Scrim/ScrimStateService
 * ^That is the brain of the scrim funnel
 */

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;
    @lazyInject(TYPES.ScrimInteralService) scrimInternalService: IScrimInternalService;
    @lazyInject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    @lazyInject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("q")
    @MLECommand()
    async queue(command: CommandMessage): Promise<void> {
        if (command.deletable) {command.delete();}

        const player = await this.playerService.getPlayerByDiscordId(command.author.id);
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

        const scrim = new Scrim(player);
        const settings = await this.scrimManagerService.getScrimSettings(player.discordId);
        if (settings) {await this.scrimInternalService.applySettings(scrim, settings);}
        await this.scrimStateService.start(scrim);
    }

    @Command("killscrims")
    @MLECommand()
    async killQueue(): Promise<void> { 
        await this.scrimManagerService.purgeAllScrims();
    }
}