import {Command, CommandMessage} from "@typeit/discord";
import {MessageReaction, User} from "discord.js";
import {Mode} from "../../../models/db/Enums/Mode";
import {Scrim} from "../../../models/internal/Scrim/Scrim";
import {ScrimStatus} from "../../../models/internal/Scrim/ScrimStatus";
import {ScrimType} from "../../../models/internal/Scrim/ScrimType";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {IScrimChannelService} from "../../../services/Scrim/ScrimChannelService";
import {IScrimCreationService} from "../../../services/Scrim/ScrimCreationService";
import {IScrimManagerService} from "../../../services/Scrim/ScrimManagerService";
import {IScrimQueueService} from "../../../services/Scrim/ScrimQueueService";
import {TYPES} from "../../../services/types";
import {CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType} from "../../helpers/CollectorHelpers";
import {MultiMessageCollectorHelper} from "../../helpers/CollectorHelpers/MultiMessageCollectorHelper";
import {MLECommand} from "../../helpers/MLECommand";

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimCreationService) scrimCreationService: IScrimCreationService;
    @lazyInject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;
    @lazyInject(TYPES.ScrimQueueService) scrimQueueService: IScrimQueueService;
    @lazyInject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;

    @Command("queue")
    @MLECommand()
    async queue(command: CommandMessage): Promise<void> {
        const scrimAuthor = await this.playerService.getPlayerByDiscordId(command.author.id);
        if (await this.scrimManagerService.isPlayerQueued(scrimAuthor)) {
            command.reply("You are already queued in another scrim.");
            return;
        }

        const scrim = new Scrim();

        // TODO: Scrim authors may not be players, must support Community Members as well
        scrim.author = scrimAuthor;
        scrim.players = [scrimAuthor];

        // TODO: Default settings can probably exist somewhere that isn't here
        // TODO: Would be neat if each player could pick their own personal default settings
        // There might be reason to create an init for this and the above lines as well
        scrim.scrimType = ScrimType.CASUAL;
        scrim.mode = Mode.DOUBLES;
        scrim.numGames = 5;

        const creationMessage = await command.reply(await this.scrimCreationService.getInitEmbed());
        await this.scrimCreationService.setupInitEmbed(creationMessage);
        creationMessage.edit(await this.scrimCreationService.getQueueEmbed(scrim));

        const collector = new MultiMessageCollectorHelper(command);
        collector.add(async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
            await reaction.users.remove(user.id);

            switch (reaction.emoji.name) {
                case "✅": {
                    scrim.status = ScrimStatus.CREATED;
                    scrim.createdTime = new Date();
                    if (!(await this.scrimManagerService.saveScrim(scrim))) {
                        return [CollectorHelperExitStatus.FAIL, "There was an error generating this scrim."];
                    }

                    const pendingMessage = await (await this.scrimChannelService.getScrimChannel())
                        .send(await this.scrimChannelService.getInitEmbed());
                    await this.scrimChannelService.setupInitEmbed(pendingMessage);
                    await pendingMessage.edit(await this.scrimChannelService.getScrimEmbed(scrim));

                    collector.add(async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
                        await reaction.users.remove(user.id);
                        
                        const scrimReactor = await this.playerService.getPlayerByDiscordId(user.id);
                        if (await this.scrimManagerService.isPlayerQueued(scrimReactor)) { 
                            await user.send("You may only join one scrim at a time.");
                            return [CollectorHelperExitStatus.WAIT];
                        }

                        switch (reaction.emoji.name) {
                            case "✅":
                                // the if prevents unnecessary edits of the post
                                // by ensuring the queue has actually changed before doing anything
                                // TODO: this check will be made obsolete once ScrimManagerService is implemented
                                if (await this.scrimQueueService.addPlayer(scrim, scrimReactor)) { 
                                    await pendingMessage.edit(await this.scrimChannelService.getScrimEmbed(scrim));
                                }

                                if (await this.scrimQueueService.isFull(scrim)) { 
                                    return [CollectorHelperExitStatus.SUCCESS];
                                }
                                break;
                            
                            case "🚫":
                                // if the queue is empty after removal, skip editing the post and just delete it
                                // the if prevents unnecessary edits of the post
                                // by ensuring the queue has actually changed before doing anything
                                // TODO: this check will be made obsolete once ScrimManagerService is implemented
                                if (await this.scrimQueueService.removePlayer(scrim, scrimReactor)) {
                                    if (await this.scrimQueueService.isEmpty(scrim)) {
                                        if (pendingMessage.deletable) { pendingMessage.delete(); }
                                        await this.scrimManagerService.purgeScrim(scrim);
                                        return [CollectorHelperExitStatus.FAIL, "The scrim queue is empty and has been terminated."];
                                    }
                                    await pendingMessage.edit(await this.scrimChannelService.getScrimEmbed(scrim));
                                }
                                break;
                        }
                        
                        return [CollectorHelperExitStatus.WAIT];
                    }, {
                        collectorType: CollectorType.REACTION,
                        collectorTarget: pendingMessage,
                        timeout: 300000 // TODO: Do not ever do this because it will leak memory, instead use a large number like 1000000
                    });
                    return [CollectorHelperExitStatus.SUCCESS, "Setup complete."];
                }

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
                
                case "1️⃣":
                    scrim.mode = Mode.SOLO;
                    break;
            }

            await creationMessage.edit(await this.scrimCreationService.getQueueEmbed(scrim));
            return [CollectorHelperExitStatus.WAIT];
        }, {
            collectorType: CollectorType.REACTION,
            collectorTarget: creationMessage,
            timeout: 300000 // TODO: Do not ever do this because it will leak memory, instead use a large number like 1000000
        });

        collector.start();
    }
}