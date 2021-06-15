import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { MLECommand } from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { ISalaryCheckService } from "../../../services/SalaryCheck/SalaryCheckService";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { RequestContextGuard } from "../../guards/RequestContextGuard";

export abstract class RunSalariesCommand {
    @lazyInject(TYPES.SalaryCheckService)
    salaryCheckService: ISalaryCheckService;

    @Command("runRanks")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Initiate full league Rocket League MMR checking",
        documentation: {
            verboseDescription:
                "Initiate full league Rocket League MMR checking, will run in the background and ping you when completed. Saves current MMR for each player's account, and updates player's peak MMRs accordingly",
        },
    })
    @MLECommand()
    async runRanks(command: CommandMessage): Promise<void> {
        await command.reply("Now running ranks.");
        await this.salaryCheckService.pingAllValidPlatforms();
        await command.reply(
            "Done running ranks. All player accounts have been checked and player's peak MMRs have been updated."
        );
    }

    @Command("rankCheck :mleid")
    @Guard(RequestContextGuard, AuthenticationGuard(AuthenticationTier.LO))
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Check the Rocket League MMRs for a given MLEID",
        documentation: {
            verboseDescription:
                "Check the Rocket League MMRs for a given MLEID. Will check MMR for all of their accounts, and update their peak MMR accordingly",
            args: {
                mleid: "The MLEID to check ranks for",
            },
        },
    })
    @MLECommand()
    async rankCheck(command: CommandMessage): Promise<void> {
        const mleid = command.args["mleid"];
        if (!mleid) {
            await command.reply("You must provide an MLEID.");
            return;
        }
        const mleIDRegex = mleid?.toString().match(/^([\d]+)$/);
        if (mleIDRegex) {
            this.salaryCheckService.pingAllValidPlatforms(mleid);
            await command.reply(`All accounts related to ${mleid} have been checked and saved.`);
        } else {
            await command.reply("You must provide a valid MLEID.");
        }
    }
}
