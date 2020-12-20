import {CommandMessage, CommandNotFound, Discord} from "@typeit/discord";
import Path from "path";
import {MLECommand} from "./helpers/MLECommand";

@Discord("|", {
    import: Path.join(__dirname, "commands", "ForRealsies", "*.command.ts")
})
export abstract class Bot {
    protected constructor() {
        console.log("For Realsies bot initializing...");
    }

    @CommandNotFound()
    @MLECommand()
    async notFoundA(command: CommandMessage): Promise<void> {
        await command.reply("Eat my bootie");
    }
}