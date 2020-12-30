import { Command, CommandMessage, Guard, Infos } from "@typeit/discord";
import { MLECommand } from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { ISalaryCheckService } from "../../../services/SalaryCheck/SalaryCheckService";

export abstract class RunSalariesCommand {
    @lazyInject(TYPES.SalaryCheckService) salaryCheckService: ISalaryCheckService;

    // TODO: Delete this command, it's only for testing purposes and will not be needed in deployment
    @Command("runsalaries")
    @MLECommand()
    async runsalaries(command: CommandMessage): Promise<void> {
        this.salaryCheckService.pingAllValidPlatforms();
        await command.reply("Salaries are now running.");
    }
}