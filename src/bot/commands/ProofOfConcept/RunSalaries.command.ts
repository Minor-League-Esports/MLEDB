import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { MLECommand } from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { ISalaryCheckService } from "../../../services/SalaryCheck/SalaryCheckService";
import { AuthenticationTier } from "../../../models/db/Enums/AuthenticationTier";
import { AuthenticationGuard } from "../../guards/AuthenticationGuard";
import { RequestContextGuard } from "../../guards/RequestContextGuard";
import { PsyonixApiPlayerSkills, PsyonixApiResponse, PsyonixApiUser } from "../../../models/internal/PsyonixApiResponse/PsyonixApiResponse.type";
import { Platform } from "../../../models/db/Enums/Platform";

export abstract class RunSalariesCommand {
    @lazyInject(TYPES.SalaryCheckService) salaryCheckService: ISalaryCheckService;

    // TODO: Delete this command, it's only for testing purposes and will not be needed in deployment
    @Command("runsalaries")
    @Guard(
        RequestContextGuard,
        AuthenticationGuard(AuthenticationTier.LO)
    )
    @Infos({
        authTier: AuthenticationTier.LO,
        description: "Initiate full league salary checking",
        documentation: {
            verboseDescription: "Initiate full league salary checking; will run in the background"
        }
    })
    @MLECommand()
    async runsalaries(command: CommandMessage): Promise<void> {
        this.salaryCheckService.pingAllValidPlatforms();

        // const testApiResponse = new PsyonixApiResponse(Platform.STEAM, 200, [new PsyonixApiUser(
        //     'Zach',
        //     [new PsyonixApiPlayerSkills({playlist: 1, tier: 1, division: 1, skill: 1, matchesPlayed: 1, winStreak: 1, sigma: 1, mu: 1})],
        //     '1234'
        // )])
        // this.salaryCheckService.save(testApiResponse);

        await command.reply("Salaries are now running.");
    }
}