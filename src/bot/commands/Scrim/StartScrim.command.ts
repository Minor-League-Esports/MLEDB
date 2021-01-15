import { Command, CommandMessage } from "@typeit/discord";
import { MessageReaction, User } from "discord.js";
import { Mode } from "../../../models/db/Enums/Mode";
import { Scrim } from "../../../models/internal/Scrim/Scrim";
import { ScrimStatus } from "../../../models/internal/Scrim/ScrimStatus";
import { ScrimType } from "../../../models/internal/Scrim/ScrimType";
import { lazyInject } from "../../../services/inversify.config";
import { IPlayerService } from "../../../services/Player/PlayerService";
import { IScrimCreationService } from "../../../services/Scrim/ScrimCreationService";
import { TYPES } from "../../../services/types";
import { CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType } from "../../helpers/CollectorHelpers";
import { MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers/MultiMessageCollectorHelper";
import { MLECommand } from "../../helpers/MLECommand";

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimService) scrimService: IScrimCreationService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("startScrim")
    @MLECommand()
    async startScrim(command: CommandMessage): Promise<void> {

        const scrim = new Scrim();
        scrim.scrimType = ScrimType.CASUAL;
        scrim.mode = Mode.DOUBLES;
        scrim.numGames = 5;

        const response = await command.reply(await this.scrimService.getInitEmbed());
        await this.scrimService.setupInitEmbed(response);
        response.edit(await this.scrimService.getQueueEmbed(scrim));

        const collector = new MultiMessageCollectorHelper(command);
        collector.add(async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
            await reaction.users.remove(user.id);

            switch (reaction.emoji.name) {
                case "✅":
                    scrim.status = ScrimStatus.CREATED;
                    // TODO: Scrim authors may not be players, must support Community Members as well
                    scrim.author = await this.playerService.getPlayerByDiscordId(command.author.id);
                    scrim.createdTime = new Date();
                    return [CollectorHelperExitStatus.SUCCESS, "Setup complete."];

                case "🚫":
                    return [CollectorHelperExitStatus.FAIL, "Setup cancelled."];

                case "2️⃣":
                    scrim.mode = Mode.DOUBLES;
                    break;

                case "3️⃣":
                    scrim.mode = Mode.STANDARD;
                    break;

                case "5️⃣":
                    scrim.numGames = 5;
                    break;

                case "7️⃣":
                    scrim.numGames = 7;
                    break;

                case "🤝":
                    scrim.scrimType = ScrimType.CASUAL;
                    break;

                case "💪":
                    scrim.scrimType = ScrimType.COMPETITIVE;
                    break;

                case "🔠":
                    scrim.scrimType = ScrimType.FOURMANS;
                    break;

                default:
                    return [CollectorHelperExitStatus.FAIL, "Reaction not supported, setup cancelled."];
            }

            await response.edit(await this.scrimService.getQueueEmbed(scrim));
            return [CollectorHelperExitStatus.WAIT];
        }, {
            collectorType: CollectorType.REACTION,
            collectorTarget: response,
            timeout: 300000 // TODO: Do not ever do this because it will leak memory, instead use a large number like 1000000
        });

        collector.start();
    }
}