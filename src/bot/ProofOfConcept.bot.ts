import {CommandMessage, CommandNotFound, Discord} from "@typeit/discord";
import * as Path from "path";
import {MLECommand} from "./helpers/MLECommand";


@Discord("!", {
    import: [
        Path.join(__dirname, "commands", "ProofOfConcept", "*.command.ts"),
        Path.join(__dirname, "commands", "Management", "*.command.ts"),
        Path.join(__dirname, "commands", "Administration", "*.command.ts"),
    ]
})
export abstract class ProofOfConceptBot {
    protected constructor() {
        console.log("Instantiating bot!");
    }
    @CommandNotFound()
    @MLECommand()
    async notFoundA(command: CommandMessage): Promise<void> {
        await command.reply("Sorry, I don't know how to do that!");
    }
}