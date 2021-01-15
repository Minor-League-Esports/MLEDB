import { Command, CommandMessage } from "@typeit/discord";
import { Message, MessageReaction, User } from "discord.js";
import { Mode } from "../../../models/db/Enums/Mode";
import { Scrim } from "../../../models/internal/Scrim/Scrim";
import { ScrimStatus } from "../../../models/internal/Scrim/ScrimStatus";
import { ScrimType } from "../../../models/internal/Scrim/ScrimType";
import { lazyInject } from "../../../services/inversify.config";
import { IPlayerService } from "../../../services/Player/PlayerService";
import { IScrimChannelService } from "../../../services/Scrim/ScrimChannelService";
import { IScrimCreationService } from "../../../services/Scrim/ScrimCreationService";
import { TYPES } from "../../../services/types";
import { CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType } from "../../helpers/CollectorHelpers";
import { MultiMessageCollectorHelper } from "../../helpers/CollectorHelpers/MultiMessageCollectorHelper";
import { MLECommand } from "../../helpers/MLECommand";

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimCreationService) scrimCreationService: IScrimCreationService;
    @lazyInject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("startScrim")
    @MLECommand()
    async startScrim(command: CommandMessage): Promise<void> {

        const scrim = new Scrim();
        scrim.scrimType = ScrimType.CASUAL;
        scrim.mode = Mode.DOUBLES;
        scrim.numGames = 5;

        const setupMessage = await command.reply(await this.scrimCreationService.getInitEmbed());
        await this.scrimCreationService.setupInitEmbed(setupMessage);
        setupMessage.edit(await this.scrimCreationService.getQueueEmbed(scrim));

        let publicMessage;

        const collector = new MultiMessageCollectorHelper(command);

        collector.add(async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
            await reaction.users.remove(user.id);

            switch (reaction.emoji.name) {
                case "✅":
                    scrim.status = ScrimStatus.CREATED;
                    // TODO: Scrim authors may not be players, must support Community Members as well
                    scrim.author = await this.playerService.getPlayerByDiscordId(command.author.id);
                    scrim.createdTime = new Date();
                    publicMessage = await this.scrimChannelService.post(scrim) as Message;
                    await this.scrimChannelService.setupPost(publicMessage);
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

            await setupMessage.edit(await this.scrimCreationService.getQueueEmbed(scrim));
            return [CollectorHelperExitStatus.WAIT];
        }, {
            collectorType: CollectorType.REACTION,
            collectorTarget: setupMessage,
            timeout: 300000 // TODO: Do not ever do this because it will leak memory, instead use a large number like 1000000
        });

        collector.add(async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
            await reaction.users.remove(user.id);

            switch (reaction.emoji.name) {
                case "✅":
                    return [CollectorHelperExitStatus.WAIT, "You signed up!"];

                default:
                    return [CollectorHelperExitStatus.WAIT];
            }
        }, {
            collectorType: CollectorType.REACTION,
            collectorTarget: publicMessage,
            timeout: 300000 // TODO: Do not ever do this because it will leak memory, instead use a large number like 1000000
        });

        collector.start();
    }
}