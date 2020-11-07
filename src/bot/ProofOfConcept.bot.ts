import {CommandMessage, CommandNotFound, Discord} from "@typeit/discord";
import * as Path from "path";
import {getORM} from "../ORMFactory";
import {Team} from "../models/Team/Team.type";
import {TeamResolver} from "../models/Team/Team.resolver";
import {League} from "../models/Enums/League";


@Discord("!",{
    import: Path.join(__dirname, "commands", "ProofOfConcept", "*.command.ts")
})
export abstract class Bot {

    @CommandNotFound()
    async notFoundA(command: CommandMessage){
        command.channel.startTyping()
        const test = new TeamResolver();
        const orm = (await getORM());
        const team = await orm.em.findOneOrFail(Team, {name:"Knights"}, {populate: true});

        await command.reply(await test.averageSalary(team))
        await command.channel.stopTyping();
    };
}