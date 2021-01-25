import {Command, CommandMessage} from "@typeit/discord";
import {Message, MessageReaction, User} from "discord.js";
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

    _scrim: Scrim;
    get scrim(): Scrim { 
        return this._scrim;
    }
    set scrim(scrim: Scrim) { 
        this._scrim = scrim;
    }

    _collector: MultiMessageCollectorHelper;
    get collector(): MultiMessageCollectorHelper { 
        return this._collector;
    }
    set collector(collector: MultiMessageCollectorHelper) { 
        this._collector = collector;
    }

    _setupMessage: Message;
    get setupMessage(): Message { 
        return this._setupMessage;
    }
    set setupMessage(creationMessage: Message) {
        this._setupMessage = creationMessage;
    }

    _queueMessage: Message;
    get queueMessage(): Message {
        return this._queueMessage;
    }
    set queueMessage(queueMessage: Message) {
        this._queueMessage = queueMessage;
    }

    _pendingMessage: Message;
    get pendingMessage(): Message {
        return this._pendingMessage;
    }
    set pendingMessage(pendingMessage: Message) {
        this._pendingMessage = pendingMessage;
    }

    pending = async (message: Message): Promise<CollectorHelperFunctionOutput> => {
        if (!(this.scrim.players.map(p => p.discordId)).includes(message.author.id)) {
            return [CollectorHelperExitStatus.WAIT];
        }

        // TODO: here is where logic for collecting enough replays goes
        // Would return success once enough replays are uploaded,
        // and waits otherwise
        return [CollectorHelperExitStatus.SUCCESS, "I'm pretty sure you just uploaded replays, thanks."];
    }

    queuing = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => { 
        await reaction.users.remove(user.id);

        // TODO: Also need to verify that the league is acceptable
        const player = await this.playerService.getPlayerByDiscordId(user.id);
        if (await this.scrimManagerService.isPlayerQueued(player)) {
            await user.send("You may only join one scrim at a time.");
            return [CollectorHelperExitStatus.WAIT];
        }

        switch (reaction.emoji.name) {
            case "✅":
                // the if prevents unnecessary edits of the post
                // by ensuring the queue has actually changed before doing anything
                // TODO: this check will be made obsolete once ScrimManagerService is implemented
                if (await this.scrimQueueService.addPlayer(this.scrim, player)) {
                    await this.queueMessage.edit(await this.scrimChannelService.getScrimEmbed(this.scrim));
                }

                if (await this.scrimQueueService.isFull(this.scrim)) {

                    // TODO: This is where a "ongoing scrim" message needs to be generated and posted,
                    // then passed into the collector as the next target for message collection
                    
                    // this.queueMessage = await (await this.scrimChannelService.getScrimChannel())
                    //     .send(await this.scrimChannelService.getInitEmbed());
                    // await this.scrimChannelService.setupInitEmbed(this.queueMessage);
                    // await this.queueMessage.edit(await this.scrimChannelService.getScrimEmbed(this.scrim));
                    
                    this.collector.add(this.pending, {
                        collectorType: CollectorType.MESSAGE,
                        collectorTarget: this.queueMessage,
                        timeout: 7200000 // TODO: this is 2 hours, might need to be fine-tuned to how long each scrim is
                    });
                    return [CollectorHelperExitStatus.SUCCESS];
                }
                break;

            case "🚫":
                // if the queue is empty after removal, skip editing the post and just delete it
                // the if prevents unnecessary edits of the post
                // by ensuring the queue has actually changed before doing anything
                // TODO: this check will be made obsolete once ScrimManagerService is implemented
                if (await this.scrimQueueService.removePlayer(this.scrim, player)) {
                    if (await this.scrimQueueService.isEmpty(this.scrim)) {
                        if (this.queueMessage.deletable) {this.queueMessage.delete();}
                        await this.scrimManagerService.purgeScrim(this.scrim);
                        return [CollectorHelperExitStatus.FAIL, "The scrim queue is empty and has been terminated."];
                    }
                    await this.queueMessage.edit(await this.scrimChannelService.getScrimEmbed(this.scrim));
                }
                break;
        }

        return [CollectorHelperExitStatus.WAIT];
    }

    confirming = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        await reaction.users.remove(user.id);
        
        switch (reaction.emoji.name) {
            case "✅": {
                await this.setupMessage.reactions.removeAll();
                await this.setupMessage.edit(await this.scrimCreationService.getCompleteEmbed(this.scrim));
                this.queueMessage = await (await this.scrimChannelService.getScrimChannel())
                    .send(await this.scrimChannelService.getInitEmbed());
                await this.scrimChannelService.setupInitEmbed(this.queueMessage);
                await this.queueMessage.edit(await this.scrimChannelService.getScrimEmbed(this.scrim));

                this.collector.add(this.queuing, {
                    collectorType: CollectorType.REACTION,
                    collectorTarget: this.queueMessage,
                    timeout: 300000 // TODO: Do not ever do this because it will leak memory, instead use a large number like 1000000
                });
                return [CollectorHelperExitStatus.SUCCESS];

            }

            case "🚫":
                return [CollectorHelperExitStatus.FAIL, "Setup cancelled."];

            default:
                return [CollectorHelperExitStatus.WAIT];
        }
    }

    setup = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => { 
        await reaction.users.remove(user.id);

        switch (reaction.emoji.name) {
            case "✅": {
                this.scrim.status = ScrimStatus.CREATED;
                this.scrim.createdTime = new Date();
                if (!(await this.scrimManagerService.saveScrim(this.scrim))) {
                    return [CollectorHelperExitStatus.FAIL, "There was an error generating this scrim."];
                }

                await this.setupMessage.edit(await this.scrimCreationService.getConfirmationEmbed(this.scrim));
                this.collector.add(this.confirming, {
                    collectorType: CollectorType.REACTION,
                    collectorTarget: this.setupMessage,
                    timeout: 300000 // TODO: Do not ever do this because it will leak memory, instead use a large number like 1000000
                });
                return [CollectorHelperExitStatus.SUCCESS];
            }

            case "🚫":
                return [CollectorHelperExitStatus.FAIL, "Setup cancelled."];

            case "2️⃣":
                this.scrim.mode = Mode.DOUBLES;
                break;

            case "3️⃣":
                this.scrim.mode = Mode.STANDARD;
                break;

            case "5️⃣":
                this.scrim.numGames = 5;
                break;

            case "7️⃣":
                this.scrim.numGames = 7;
                break;

            case "🤝":
                this.scrim.scrimType = ScrimType.CASUAL;
                break;

            case "💪":
                this.scrim.scrimType = ScrimType.COMPETITIVE;
                break;

            case "🔠":
                this.scrim.scrimType = ScrimType.FOURMANS;
                break;

            case "1️⃣":
                this.scrim.mode = Mode.SOLO;
                break;
        }

        await this.setupMessage.edit(await this.scrimCreationService.getQueueEmbed(this.scrim));
        return [CollectorHelperExitStatus.WAIT];
    }

    @Command("queue")
    @MLECommand()
    async queue(command: CommandMessage): Promise<void> {
        const scrimAuthor = await this.playerService.getPlayerByDiscordId(command.author.id);
        if (await this.scrimManagerService.isPlayerQueued(scrimAuthor)) {
            command.reply("You are already queued in another scrim.");
            return;
        }

        this.scrim = new Scrim();

        // TODO: Scrim authors may not be players, must support Community Members as well
        this.scrim.author = scrimAuthor;
        this.scrim.players = [scrimAuthor];

        // TODO: Default settings can probably exist somewhere that isn't here
        // TODO: Would be neat if each player could pick their own personal default settings
        // There might be reason to create an init for this and the above lines as well
        this.scrim.scrimType = ScrimType.CASUAL;
        this.scrim.mode = Mode.DOUBLES;
        this.scrim.numGames = 5;

        this.setupMessage = await command.reply(await this.scrimCreationService.getInitEmbed());
        await this.scrimCreationService.setupInitEmbed(this.setupMessage);
        await this.setupMessage.edit(await this.scrimCreationService.getQueueEmbed(this.scrim));

        this.collector = new MultiMessageCollectorHelper(command);
        this.collector.add(this.setup, {
            collectorType: CollectorType.REACTION,
            collectorTarget: this.setupMessage,
            timeout: 300000 // TODO: Do not ever do this because it will leak memory, instead use a large number like 1000000
        });

        this.collector.start();
    }
}