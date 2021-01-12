import { Command, CommandMessage } from "@typeit/discord";
import { MLECommand } from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { ISalaryCheckService } from "../../../services/SalaryCheck/SalaryCheckService";

export abstract class SalaryCheckCommand {
    @lazyInject(TYPES.SalaryCheckService) salaryCheckService: ISalaryCheckService;

    @Command("salarycheck :mleid")
    @MLECommand()
    async salarycheck(command: CommandMessage): Promise<void> {
        const mleid = command.args["mleid"];
        if (!mleid) {
            await command.reply("You must provide an MLEID.");
            return;
        }
        const mleIDRegex = mleid?.toString().match(/^([\d]+)$/);
        if (mleIDRegex) {
            this.salaryCheckService.pingAllValidPlatforms(mleid);
            await command.reply(`All accounts related to ${mleid} have been checked and saved.`);
        }
        else {
            await command.reply("You must provide a valid MLEID.");
        }
    }
}