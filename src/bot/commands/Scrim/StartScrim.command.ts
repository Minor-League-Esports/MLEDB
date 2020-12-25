import { Command, CommandMessage } from "@typeit/discord";
import { MessageReaction, User } from "discord.js";
import { Mode } from "../../../models/db/Enums/Mode";
import { Scrim } from "../../../models/internal/Scrim/Scrim";
import { ScrimStatus } from "../../../models/internal/Scrim/ScrimStatus";
import { ScrimType } from "../../../models/internal/Scrim/ScrimType";
import { lazyInject } from "../../../services/inversify.config";
import { IPlayerService } from "../../../services/Player/PlayerService";
import { IScrimService } from "../../../services/Scrim/ScrimService";
import { TYPES } from "../../../services/types";
import { CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType } from "../../helpers/CollectorHelpers";
import { MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers/MultiMessageCollectorHelper";
import { MLECommand } from "../../helpers/MLECommand";

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimService) scrimService: IScrimService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("startScrim")
    @MLECommand()
    async startScrim(command: CommandMessage) {
        const collector = new MultiMessageCollectorHelper(command);
        const embed = await this.scrimService.initializeStartScrim(command);

        const scrim = new Scrim();
        scrim.scrimType = ScrimType.CASUAL;
        scrim.mode = Mode.DOUBLES;
        scrim.numGames = 5;

        collector.add(async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
            await reaction.users.remove(user.id);
            switch (reaction.emoji.name) {
                case "✅":
                    scrim.status = ScrimStatus.CREATED;
                    scrim.author = await this.playerService.getPlayerByDiscordId(command.author.id);
                    scrim.createdTime = new Date();
                    return [CollectorHelperExitStatus.SUCCESS, "Setup complete."];

                case "🚫":
                    return [CollectorHelperExitStatus.FAIL, "Setup cancelled."];

                case "2️⃣":
                    scrim.mode = Mode.DOUBLES;
                    return [CollectorHelperExitStatus.WAIT, "Game mode set to: Doubles"];

                case "3️⃣":
                    scrim.mode = Mode.STANDARD;
                    return [CollectorHelperExitStatus.WAIT, "Game mode set to: Standard"];

                case "5️⃣":
                    scrim.numGames = 5;
                    return [CollectorHelperExitStatus.WAIT, "numGames set to: Best of 5"];

                case "7️⃣":
                    scrim.numGames = 7;
                    return [CollectorHelperExitStatus.WAIT, "numGames set to: Best of 7"];

                case "🔠":
                    scrim.scrimType = ScrimType.FOURMANS;
                    return [CollectorHelperExitStatus.WAIT, "Scrim Type set to: Four Mans"];

                default:
                    return [CollectorHelperExitStatus.FAIL, "Reaction not supported, setup cancelled."];
            }

        }, {
            collectorType: CollectorType.REACTION,
            collectorTarget: embed,
            timeout: 300000 // TODO: Do not ever do this because it will leak memory, instead use a large number like 1000000
        });

        collector.start();

    }
}