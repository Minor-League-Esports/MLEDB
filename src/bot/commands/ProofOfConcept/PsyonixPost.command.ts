import { Command, CommandMessage } from "@typeit/discord";
import { MLECommand } from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { IPsyonixService } from "../../../services/Psyonix/PsyonixService";
import { injectable } from "inversify";

@injectable()
export abstract class PsyonixPostCommand {
    @lazyInject(TYPES.PsyonixService) psyonixService: IPsyonixService;

    @Command("psyonixpost :platform :trackerId")
    @MLECommand()
    async psyonixpost(command: CommandMessage): Promise<void> {
        const platform = command.args["platform"];
        const trackerId = command.args["trackerId"];

        try {
            const response = await this.psyonixService.post(platform, [trackerId]);

            const json = await response.json();
            console.log(JSON.stringify(json, null, 2));

            await command.reply("I am definitely working in some capacity!");
        } catch (e) {
            await command.reply("I am definitely not working correctly!");
            console.log(e);
        }
    }
}