import { Command, CommandMessage } from "@typeit/discord";
import { MLECommand } from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { IPsyonixService } from "../../../services/Psyonix/PsyonixService";
import { injectable } from "inversify";

@injectable()
export abstract class PsyonixPostCommand {
    @lazyInject(TYPES.PsyonixService) psyonixService: IPsyonixService;

    @Command("psyonixpost :mleid")
    @MLECommand()
    async psyonixpost(command: CommandMessage): Promise<void> {
        const mleid = command.args["mleid"];

        try {
            const responses = [];
            const response = await this.psyonixService.getResponseByMleid(mleid);
            for (let r of response) {
                await r.init();
                responses.push(r);
            }
            console.log(JSON.stringify(responses, null, 2));

            await command.reply("I am definitely working in some capacity!");
        } catch (e) {
            await command.reply("I am definitely not working correctly!");
            console.log(e);
        }
    }
}