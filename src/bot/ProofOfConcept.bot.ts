import {ArgsOf, CommandMessage, CommandNotFound, Discord, On} from "@typeit/discord";
import * as Path from "path";
import {MLECommand} from "./helpers/MLECommand";
import {lazyInject} from "../services/inversify.config";
import {TYPES} from "../services/types";
import {ITransactionService} from "../services/Team/TransactionService";
import {IPlayerService} from "../services/Player/PlayerService";
import {PlayerInput} from "../models/db/Player/Player.inputs";
import {fileExtension} from "../constants";
import {IScrimStateService} from "../services/Scrim/ScrimStateService";

@Discord("!", {
    import: [
        Path.join(__dirname, "commands", "ProofOfConcept", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Management", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Administration", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Informational", `*.command${fileExtension}`),
        Path.join(__dirname, "commands", "Scrim", `*.command${fileExtension}`),
    ]
})

export abstract class ProofOfConceptBot {
    @lazyInject(TYPES.TransactionService) transactionService:ITransactionService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.ScrimStateService) scrimStateService: IScrimStateService;

    @On("ready")
    async onReady(): Promise<void> {
        console.log("Running onReady...");
        await this.scrimStateService.onReady();
    }

    @On("guildMemberRemove")
    async onGuildMemberRemove([member]: ArgsOf<"guildMemberRemove">): Promise<void> {
        console.log(`This guy was yeeted or self yeeted:  ${member.displayName}`);
        const player = await this.playerService.getPlayerByDiscordId(member.id);
        console.log(`Their previous team was: ${player.team.name}`);
        const playerInput = new PlayerInput();
        playerInput.team = "FA"; //TODO: needs to not be FA in prod.
        await this.playerService.updatePlayer(playerInput,player.id);
        const player2 = await this.playerService.getPlayerByDiscordId(member.id);
        console.log(`Their new team is: ${player2.team.name}`);
    }

    protected constructor() {
        console.log("Instantiating bot!");
    }

    @CommandNotFound()
    @MLECommand()
    async notFoundA(command: CommandMessage): Promise<void> {
        await command.reply("Sorry, I don't know how to do that!");
    }
}

