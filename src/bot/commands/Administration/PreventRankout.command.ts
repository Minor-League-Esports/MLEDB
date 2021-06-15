import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { MLECommand } from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { IDiscordHelperService } from "../../../services/DiscordHelper/DiscordHelperService";
import { IEloWorkerService } from "../../../services/Elo/EloWorkerService";
import { ILogService } from "../../../services/Log/LogService";

export abstract class PreventRankoutCommand {
    @lazyInject(TYPES.DiscordHelperService) dhs: IDiscordHelperService;
    @lazyInject(TYPES.EloWorkerService) eloWorkerService: IEloWorkerService;
    @lazyInject(TYPES.LogService) ls: ILogService;

    @Command("preventRankout :id")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Prevent a player from automatically having their league changed on monday.",
        documentation: {
            verboseDescription:
                "Prevent a player from automatically having their league changed on monday. *This will only be in effect for a single week, and the player will be handled normally after this coming monday.*",
            args: {
                id: "The player to prevent a rankout for, this can be an MLEID, or a Discord Mention (<@ their discord id >)",
            },
        },
    })
    @MLECommand()
    async preventRankout(command: CommandMessage): Promise<void> {
        if (!command.args["id"]) {
            await command.reply("Please provide a player identifier");
            return;
        }

        try {
            const player = await this.dhs.resolvePlayerId(command.args["id"]);
            await this.eloWorkerService.preventPlayerRankout(player.id);
            await command.reply(
                `${player.name} will not change leagues automatically the next time rankouts are processed.`
            );
        } catch (e) {
            this.ls.warn(e.message + "\n" + e.stack);
            await command.reply(
                "I couldn't figure out who you were talking about, please make sure you are using a valid MLEID or Discord Mention."
            );
        }
    }
}
