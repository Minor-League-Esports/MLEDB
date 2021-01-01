import {ArgsOf, CommandMessage, CommandNotFound, Discord, On} from "@typeit/discord";
import * as Path from "path";
import {MLECommand} from "./helpers/MLECommand";
import {lazyInject} from "../services/inversify.config";
import {TYPES} from "../services/types";
import {ITransactionService} from "../services/Team/TransactionService";
import {IPlayerService} from "../services/Player/PlayerService";
import {PlayerInput} from "../models/db/Player/Player.inputs";

const extension = process.env["NODE_ENV"] === "development" ? ".ts" : ".js";

@Discord("!", {
    import: [
        Path.join(__dirname, "commands", "ProofOfConcept", `*.command${extension}`),
        Path.join(__dirname, "commands", "Management", `*.command${extension}`),
        Path.join(__dirname, "commands", "Administration", `*.command${extension}`),
        Path.join(__dirname, "commands", "Informational", `*.command${extension}`),
    ]
})

export abstract class ProofOfConceptBot {
    @lazyInject(TYPES.TransactionService) transactionService:ITransactionService;
    @lazyInject(TYPES.PlayerService) playerService:IPlayerService;

    @On("guildMemberRemove")
    async onGuildMemberRemove([member]: ArgsOf<"guildMemberRemove">) {
        console.log(`This guy was yeeted or self yeeted:  ${member.displayName}`);
        const player = await this.playerService.getPlayerByDiscordId(member.id)
        console.log(`Their previous team was: ${player.team.name}`)
        const playerInput = new PlayerInput();
        playerInput.team = "FA" //TODO: needs to not be FA in prod.
        await this.playerService.updatePlayer(playerInput,player.id);
        const player2 = await this.playerService.getPlayerByDiscordId(member.id)
        console.log(`Their new team is: ${player2.team.name}`)
    }

    protected constructor() {
        console.log("Instantiating bot!");
    }
    @CommandNotFound()
    @MLECommand()

    async notFoundA(command: CommandMessage) {
        await command.reply("Sorry, I don't know how to do that!");
    };
}

