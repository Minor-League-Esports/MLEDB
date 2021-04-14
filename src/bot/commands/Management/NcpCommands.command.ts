import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { injectable } from "inversify";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { IEloDbService } from "../../../services/Elo/EloDbService";
import { IEloService } from "../../../services/Elo/EloService";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { MLECommand } from "../../helpers/MLECommand";

@injectable()
export abstract class NcpCommands {
    @lazyInject(TYPES.EloService) eloService: IEloService;
    @lazyInject(TYPES.EloDbService) eloDbService: IEloDbService;

    @Command("markNcp :replayId")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.ADMIN)
    )
    @Infos({
        authTier: AuthenticationTier.ADMIN,
        description: "",
        documentation: {
            verboseDescription: "",
            args: {

            }
        }
    })
    @MLECommand()
    async markNcp(command: CommandMessage): Promise<void> {
        const {replayId} = command.args;
        await this.eloService.markNcp(replayId, true);
    }
}