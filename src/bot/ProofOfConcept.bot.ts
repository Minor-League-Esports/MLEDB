import {CommandMessage, CommandNotFound, Discord} from "@typeit/discord";
import * as Path from "path";
import {getORM} from "../ORMFactory";
import {Team} from "../models/Team/Team.type";
import {TeamResolver} from "../models/Team/Team.resolver";
import {League} from "../models/Enums/League";
import { WithTyping } from "./WithTyping";


@Discord("!",{
    import: Path.join(__dirname, "commands", "ProofOfConcept", "*.command.ts")
})
export abstract class Bot {

    @CommandNotFound()
    @WithTyping()
    async notFoundA(command: CommandMessage){
        await command.reply("Sorry, I don't know how to do that!");
    };
}