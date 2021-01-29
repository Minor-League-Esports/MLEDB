import {Command, CommandMessage} from "@typeit/discord";
import {Client, Message, MessageReaction, User} from "discord.js";
import {Mode, modeToInt} from "../../../models/db/Enums/Mode";
import {Scrim} from "../../../models/internal/Scrim/Scrim";
import {ScrimStatus} from "../../../models/internal/Scrim/ScrimStatus";
import {ScrimType} from "../../../models/internal/Scrim/ScrimType";
import {lazyInject} from "../../../services/inversify.config";
import {IPlayerService} from "../../../services/Player/PlayerService";
import {IScrimChannelService} from "../../../services/Scrim/ScrimChannelService";
import {IScrimSetupService} from "../../../services/Scrim/ScrimSetupService";
import {IScrimManagerService} from "../../../services/Scrim/ScrimManagerService";
import {IScrimPendingService} from "../../../services/Scrim/ScrimPendingService";
import {IScrimQueuingService} from "../../../services/Scrim/ScrimQueuingService";
import {TYPES} from "../../../services/types";
import {CollectorHelperExitStatus, CollectorHelperFunctionOutput, CollectorType} from "../../helpers/CollectorHelpers";
import {MultiMessageCollectorHelper} from "../../helpers/CollectorHelpers/MultiMessageCollectorHelper";
import {MLECommand} from "../../helpers/MLECommand";

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimSetupService) scrimSetupService: IScrimSetupService;
    @lazyInject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    @lazyInject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;
    @lazyInject(TYPES.ScrimChannelService) scrimChannelService: IScrimChannelService;
    @lazyInject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @lazyInject(TYPES.PlayerService) playerService: IPlayerService;
    @lazyInject(TYPES.DiscordClient) discordClient: Client;
    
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
    set setupMessage(setupMessage: Message) {
        this._setupMessage = setupMessage;
    }

    _queueMessage: Message;
    get queueMessage(): Message {
        return this._queueMessage;
    }
    set queueMessage(queueMessage: Message) {
        this._queueMessage = queueMessage;
    }

    _teammatesMessage: Message;
    get teammatesMessage(): Message { 
        return this._teammatesMessage;
    }
    set teammatesMessage(message: Message) { 
        this._teammatesMessage = message;
    }

    _lobbyMessage: Message;
    get lobbyMessage(): Message {
        return this._lobbyMessage;
    }
    set lobbyMessage(lobbyMessage: Message) {
        this._lobbyMessage = lobbyMessage;
    }

    _pendingMessage: Message;
    get pendingMessage(): Message {
        return this._pendingMessage;
    }
    set pendingMessage(pendingMessage: Message) {
        this._pendingMessage = pendingMessage;
    }

    generateTeams = async (): Promise<void> => {
        switch (this.scrim.scrimType) { 
            // TODO: these types should all have their own generation methods
            case ScrimType.CASUAL:
            case ScrimType.COMPETITIVE:
            case ScrimType.ROUND_ROBIN: {
                this.scrim.shufflePlayers();
                this.scrim.setTeamBlue(this.scrim.players.slice(0, modeToInt(this.scrim.mode)));
                this.scrim.setTeamOrange(this.scrim.players.slice(modeToInt(this.scrim.mode)));
                break;
            }
        }
        return;
    }

    scrimOnLobbyInfo = async (): Promise<void> => { 
        // send every player the lobby info DM
        for (const player of this.scrim.players) {
            // TODO: uncomment this so that the scrim author doesn't receive this DM
            // if (player.discordId === this.scrim.author.discordId) {continue;}
            await this.discordClient.users.cache.get(player.discordId)
                ?.send(await this.scrimPendingService.getLobbyInfoEmbed(this.scrim));
        }

        this.pendingMessage = await (await this.scrimChannelService.getReportChannel())
            .send(await this.scrimPendingService.getPendingEmbed(this.scrim));

        this.scrim.status = ScrimStatus.IN_PROGRESS;
        this.collector.add(this.collectReplays, {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: this.pendingMessage,
            timeout: 7200000 // TODO: this is 2 hours, might need to be fine-tuned to how long each scrim is
        });
    }

    scrimOnFull = async (): Promise<void> => {
        this.scrim.status = ScrimStatus.FULL;
        this.generateTeams();

        for (const player of this.scrim.players) {
            // TODO: uncomment this so that the scrim author doesn't receive this DM
            // if (player.discordId === this.scrim.author.discordId) {continue;}
            this.discordClient.users.cache.get(player.discordId)
                ?.send(await this.scrimPendingService.getLobbyPendingEmbed(this.scrim));
        }

        this.lobbyMessage = await this.discordClient.users.cache.get(this.scrim.author.discordId)
            ?.send(await this.scrimPendingService.getLobbyCollectionEmbed(this.scrim)) as Message;

        this.collector.add(this.collectLobbyInfo, {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: this.lobbyMessage,
            timeout: 300000 // 5 minutes
        });
    }

    scrimOnEmpty = async (): Promise<void> => { 
        if (this.queueMessage.deletable) {this.queueMessage.delete();}
        await this.scrimManagerService.purgeScrim(this.scrim);
    }

    goToCollectTeammates = async (user: User): Promise<void> => {
        this.teammatesMessage = await this.queueMessage.channel.send(`${user}, if you are queuing with a team, please ping your teammates now. Otherwise, ping yourself.`);
        this.collector.add(this.collectPingsAsPlayers, {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: this.teammatesMessage,
            timeout: 30000 // 30 seconds
        });
    }

    goToCollectPlayersOrOnFull = async (reason?: string): Promise<void> => { 
        if (reason) {
            const reply = await this.teammatesMessage.channel
                .send(`${this.teammatesMessage.mentions.members?.first()} ${reason}`);
            reply.delete({timeout: 5000});
        }
        if (this.teammatesMessage?.deletable) {await this.teammatesMessage.delete();}

        if (this.scrim.isFull()) {
            await this.scrimOnFull();
            return;
        }
        if (this.scrim.isEmpty()) { 
            await this.scrimOnEmpty();
            return;
        }

        this.collector.add(this.collectPlayers, {
            collectorType: CollectorType.REACTION,
            collectorTarget: this.queueMessage,
            timeout: 3600000 // 1 hour
        });
    }

    collectReplays = async (message: Message): Promise<CollectorHelperFunctionOutput> => {
        if (!(this.scrim.players.map(p => p.discordId)).includes(message.author.id)) {
            return [CollectorHelperExitStatus.WAIT];
        }

        console.log(JSON.stringify(this.scrim, null, 2));

        // TODO: here is where logic for collecting enough replays goes
        // Would return success once enough replays are uploaded,
        // and waits otherwise
        await message.delete();
        if (this.pendingMessage.deletable) {await this.pendingMessage.delete();}
        if (this.queueMessage.deletable) {await this.queueMessage.delete();}
        if (this.setupMessage.deletable) {await this.setupMessage.delete();}
        return [CollectorHelperExitStatus.SUCCESS];
    }

    collectLobbyInfo = async (message: Message): Promise<CollectorHelperFunctionOutput> => { 
        if (!this.scrim.lobbyInfo.user) { 
            this.scrim.setLobbyName(message.content);
            await this.lobbyMessage.edit(await this.scrimPendingService.getLobbyCollectionEmbed(this.scrim));
            return [CollectorHelperExitStatus.WAIT];
        }

        if (!this.scrim.lobbyInfo.pass) {
            this.scrim.setLobbyPass(message.content);
            await this.lobbyMessage.edit(await this.scrimPendingService.getLobbyCollectionEmbed(this.scrim));
            return [CollectorHelperExitStatus.WAIT];
        }

        await this.lobbyMessage.edit(await this.scrimPendingService.getLobbyCollectionEmbed(this.scrim));
        if (["yes", "ye", "y"].includes(message.content)) {
            await this.scrimOnLobbyInfo();
            return [CollectorHelperExitStatus.SUCCESS];
        }
        return [CollectorHelperExitStatus.FAIL];
    }

    collectPingsAsPlayers = async (message: Message): Promise<CollectorHelperFunctionOutput> => {
        if (message.author.id !== this.teammatesMessage.mentions.members?.first()?.id) {
            return [CollectorHelperExitStatus.WAIT];
        }
        if (message.deletable) {await message.delete();}

        const mentionIds = message.mentions.members?.map(e => e.id);
        if (!mentionIds || !mentionIds.length) {
            await this.goToCollectPlayersOrOnFull("I couldn't figure out who you pinged.");
            return [CollectorHelperExitStatus.SUCCESS];
        }

        // We try -> catch this because getPlayerByDiscordId throws an error if it fails.
        // We don't want to kill the scrim process if that fails, we just want to go back to collecting reactions.
        let players;
        try {
            players = await Promise.all(
                mentionIds.map(async (id) => await this.playerService.getPlayerByDiscordId(id))
            );
        }
        catch {
            await this.goToCollectPlayersOrOnFull("You pinged somebody who is not a player or Free Agent.");
            return [CollectorHelperExitStatus.SUCCESS];
        }
        
        if (players.length > this.scrim.spotsRemaining()) {
            await this.goToCollectPlayersOrOnFull("You pinged too many or too few players.");
            return [CollectorHelperExitStatus.SUCCESS];
        }

        for (const player of players) {
            this.scrim.addPlayer(player);
        }
        await this.queueMessage.edit(await this.scrimQueuingService.getQueuingEmbed(this.scrim));

        await this.goToCollectPlayersOrOnFull();
        return [CollectorHelperExitStatus.SUCCESS];
    }

    collectPlayers = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        if (reaction.message.channel.type !== "dm") {await reaction.users.remove(user.id);}

        // TODO: Delete this after testing is done.
        // Manual override for Riz to add something via ping
        if (reaction.emoji.name === "😄" &&
            user.id === "190866782926536704") { 
            await this.goToCollectTeammates(user);
            return [CollectorHelperExitStatus.SUCCESS];
        }

        const player = await this.playerService.getPlayerByDiscordId(user.id);
        switch (reaction.emoji.name) {
            case "✅": {
                if (player.league !== this.scrim.author.league) {
                    await user.send("You may only join scrims of your own league.");
                    return [CollectorHelperExitStatus.WAIT];
                }
                if (this.scrim.isPlayerQueued(player)) {
                    await user.send("You may only join one scrim at a time.");
                    return [CollectorHelperExitStatus.WAIT];
                }

                switch (this.scrim.scrimType) {
                    // TODO: These types should default to collecting pinged players, instead of defaulting
                    case ScrimType.CASUAL:
                    case ScrimType.COMPETITIVE:       
                    default: {
                        if (this.scrim.addPlayer(player)) {
                            await user.send("You have joined a scrim.");
                            await this.queueMessage.edit(await this.scrimQueuingService.getQueuingEmbed(this.scrim));
                        }
                    }
                }
                break;
            }

            case "🚫": {
                if (this.scrim.removePlayer(player)) {
                    await user.send("You have left a scrim.");
                    await this.queueMessage.edit(await this.scrimQueuingService.getQueuingEmbed(this.scrim));
                }
                break;
            }
        }

        await this.goToCollectPlayersOrOnFull();
        return [CollectorHelperExitStatus.SUCCESS];
    }

    collectScrimConfirm = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        if (reaction.message.channel.type !== "dm") { await reaction.users.remove(user.id);}
        
        switch (reaction.emoji.name) {
            case "✅": {
                try {
                    await this.setupMessage.reactions.removeAll();
                } catch {
                    console.log("Cannot remove DM reactions.");
                }

                await this.setupMessage.edit(await this.scrimSetupService.getCompleteEmbed(this.scrim));
                
                this.queueMessage = await (await this.scrimChannelService.getScrimChannel())
                    .send(await this.scrimQueuingService.getInitEmbed());
                await this.scrimQueuingService.setupInitEmbed(this.queueMessage);
                await this.queueMessage.edit(await this.scrimQueuingService.getQueuingEmbed(this.scrim));

                await this.goToCollectPlayersOrOnFull();
                return [CollectorHelperExitStatus.SUCCESS];

            }

            case "🚫":
                return [CollectorHelperExitStatus.FAIL, "Setup cancelled."];
        }

        return [CollectorHelperExitStatus.WAIT];
    }

    collectScrimSettings = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        if (reaction.message.channel.type !== "dm") {await reaction.users.remove(user.id);}

        switch (reaction.emoji.name) {
            case "✅": {
                this.scrim.status = ScrimStatus.CREATED;
                this.scrim.createdTime = new Date();
                if (!(await this.scrimManagerService.saveScrim(this.scrim))) {
                    return [CollectorHelperExitStatus.FAIL, "There was an error generating this scrim."];
                }

                await this.setupMessage.edit(await this.scrimSetupService.getConfirmationEmbed(this.scrim));
                this.collector.add(this.collectScrimConfirm, {
                    collectorType: CollectorType.REACTION,
                    collectorTarget: this.setupMessage,
                    timeout: 300000 // 5 minutes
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
                this.scrim.scrimType = ScrimType.ROUND_ROBIN;
                break;

            case "1️⃣":
                this.scrim.mode = Mode.SOLO;
                break;
        }

        await this.setupMessage.edit(await this.scrimSetupService.getSetupEmbed(this.scrim));
        return [CollectorHelperExitStatus.WAIT];
    }

    @Command("queue")
    @MLECommand()
    async queue(command: CommandMessage): Promise<void> {
        // this is a DM only command
        if (command.channel.type !== "dm") { return; }

        const player = await this.playerService.getPlayerByDiscordId(command.author.id);
        if (await this.scrimManagerService.isPlayerQueued(player)) {
            command.reply("You are already queued in another scrim.");
            return;
        }

        this.scrim = new Scrim(player);

        this.setupMessage = await command.channel.send(await this.scrimSetupService.getInitEmbed());
        await this.scrimSetupService.setupInitEmbed(this.setupMessage);
        await this.setupMessage.edit(await this.scrimSetupService.getSetupEmbed(this.scrim));

        this.collector = new MultiMessageCollectorHelper(command);
        this.collector.add(this.collectScrimSettings, {
            collectorType: CollectorType.REACTION,
            collectorTarget: this.setupMessage,
            timeout: 900000 // 15 minutes
        });

        this.collector.start();
    }
}