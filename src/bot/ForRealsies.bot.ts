import { CommandMessage, CommandNotFound, Discord } from "@typeit/discord";
import Path from "path";
import { MLECommand } from "./helpers/MLECommand";
import { fileExtension } from "../constants";
import { lazyInject } from "../services/inversify.config";
import { ILogService } from "../services/Log/LogService";
import { TYPES } from "../services/types";

@Discord("|", {
    import: Path.join(__dirname, "commands", "ForRealsies", `*.command${fileExtension}`),
})
export abstract class Bot {
    @lazyInject(TYPES.LogService) ls: ILogService;
    protected constructor() {
        this.ls.log("For Realsies bot initializing...");
    }

    @CommandNotFound()
    @MLECommand()
    async notFoundA(command: CommandMessage): Promise<void> {
        await command.reply("Eat my bootie");
    }
}
