import { Command, CommandMessage } from "@typeit/discord";
import { Message, MessageReaction, User } from "discord.js";
import { inject, injectable } from "inversify";
import { ScrimService } from "../../../services/Scrim/ScrimService";
import { TYPES } from "../../../services/types";
import { CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType } from "../../helpers/CollectorHelpers";
import { MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers/MultiMessageCollectorHelper";
import { MLECommand } from "../../helpers/MLECommand";

@injectable()
export abstract class StartScrimCommand {
    @inject(TYPES.ScrimService) scrimService: ScrimService;
    @Command("startScrim")
    @MLECommand()
    async startScrim(command: CommandMessage) {
        const collector = new MultiMessageCollectorHelper(command);

        const embed = await this.scrimService.initializeStartScrim(command);

        collector.add(async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
            await reaction.users.remove(user.id);
            switch (reaction.emoji.name) {
                case '✅':
                    return [CollectorHelperExitStatus.FAIL, "You lose. Get good. GC Never. Back to bronze"];

                case '🚫':
                    return [CollectorHelperExitStatus.WAIT, "Yoot"];

                case '⬆️':
                    return [CollectorHelperExitStatus.WAIT, "Yeet"];

                default:
                    return [CollectorHelperExitStatus.SUCCESS, "Thank you for not killing people today."];
            }

        }, {
            collectorType: CollectorType.REACTION,
            collectorTarget: embed,
            timeout: 300000 // TODO: Do not ever do this because it will leak memory, instead use a large number like 1000000
        });

        collector.add(async (message: Message) => {
            return [CollectorHelperExitStatus.SUCCESS, "This is the second part of the puzzle kiddo"];
        })

        collector.start();

    }
}