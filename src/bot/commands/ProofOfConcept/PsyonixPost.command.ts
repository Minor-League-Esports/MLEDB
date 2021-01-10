import {Command, CommandMessage, Guard} from "@typeit/discord";
import { MLECommand } from "../../helpers/MLECommand";
import { lazyInject } from "../../../services/inversify.config";
import { TYPES } from "../../../services/types";
import { IPsyonixService } from "../../../services/Psyonix/PsyonixService";
import { injectable } from "inversify";
import {RequestContextGuard} from "../../guards/RequestContextGuard";

@injectable()
export abstract class PsyonixPostCommand {
    @lazyInject(TYPES.PsyonixService) psyonixService: IPsyonixService;

    @Command("psyonixpost :mleid")
    @Guard(
        RequestContextGuard
    )
    @MLECommand()
    async psyonixpost(command: CommandMessage): Promise<void> {
        const mleid = command.args["mleid"];

        try {
            const responses = [];
            const response = await this.psyonixService.getResponseByMleid(mleid);
            for (const r of response) {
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