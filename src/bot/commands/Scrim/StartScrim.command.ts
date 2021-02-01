import {Command, CommandMessage} from "@typeit/discord";
import {Scrim} from "../../../models/internal/Scrim/Scrim";
import {ScrimStatus} from "../../../models/internal/Scrim/ScrimStatus";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {IScrimManagerService} from "../../../services/Scrim/ScrimManagerService";
import {TYPES} from "../../../services/types";
import {MLECommand} from "../../helpers/MLECommand";
import {IScrimStateService} from "../../../services/Scrim/ScrimStateService";

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;
    @lazyInject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("queue")
    @MLECommand()
    async queue(command: CommandMessage): Promise<void> {
        // this is a DM only command
        if (command.channel.type !== "dm") { return; }

        const player = await this.playerService.getPlayerByDiscordId(command.author.id);
        if (await this.scrimManagerService.isQueued(player.discordId)) {
            command.reply("You are already queued in another scrim.");
            return;
        }

        const scrim = new Scrim(player);
        await this.scrimManagerService.saveScrim(scrim);
        await this.scrimStateService.set(scrim, ScrimStatus.INITIALIZING);
    }

    @Command("killqueue")
    @MLECommand()
    async killQueue(): Promise<void> { 
        await this.scrimManagerService.purgeAllScrims();
    }
}