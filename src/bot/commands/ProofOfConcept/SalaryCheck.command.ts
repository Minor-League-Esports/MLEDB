import { Command, CommandMessage } from "@typeit/discord";
import { MLECommand } from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { Platform } from "../../../models/db/Enums/Platform";
import { ISalaryCheckService } from "../../../services/SalaryCheck/SalaryCheckService";

export abstract class SalaryCheckCommand {
    @lazyInject(TYPES.SalaryCheckService) salaryCheckService: ISalaryCheckService;

    @Command("salarycheck :mleid")
    @MLECommand()
    async salarycheck(command: CommandMessage): Promise<void> {
        const mleid = command.args["mleid"];
        for (let platform of [Platform.STEAM, Platform.PS4, Platform.XBOX]) {
            const accountsArrays = await this.salaryCheckService.getMleidPlatformAccountsAndSplit(platform, mleid);
            for (let array of accountsArrays) {
                this.salaryCheckService.pingWithSplitOnFail(platform, array);
            }
        }
        await command.reply("I am definitely working in some capacity!");
    }
}