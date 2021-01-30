import {Command, CommandMessage} from "@typeit/discord";
import {Client, Message, MessageReaction, User} from "discord.js";
import {Mode} from "../../../models/db/Enums/Mode";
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
import {IScrimService} from "../../../services/Scrim/ScrimService";

export abstract class StartScrimCommand {
    @lazyInject(TYPES.ScrimService) scrimService: IScrimService;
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

    scrimOnLobbyInfo = async (): Promise<void> => {
        await this.scrimService.setStatus(this.scrim, ScrimStatus.IN_PROGRESS);

        // send every player the lobby info DM
        for (const playerDiscordId of this.scrim.playerDiscordIds) {
            // TODO: uncomment this so that the scrim author doesn't receive this DM
            // if (player.discordId === this.scrim.author.discordId) {continue;}
            await this.discordClient.users.cache.get(playerDiscordId)
                ?.send(await this.scrimPendingService.getLobbyInfoEmbed(this.scrim));
        }

        const pendingMessage = await (await this.scrimChannelService.getReportChannel())
            .send(await this.scrimPendingService.getPendingEmbed(this.scrim));
        await this.scrimService.setPendingMessage(this.scrim, pendingMessage);

        this.collector.add(this.collectReplays, {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: pendingMessage,
            timeout: 7200000 // TODO: this is 2 hours, might need to be fine-tuned to how long each scrim is
        });
    }

    scrimOnFull = async (): Promise<void> => {
        await this.scrimService.setStatus(this.scrim, ScrimStatus.FULL);

        for (const playerDiscordId of this.scrim.playerDiscordIds) {
            // TODO: uncomment this so that the scrim author doesn't receive this DM
            // if (player.discordId === this.scrim.author.discordId) {continue;}
            this.discordClient.users.cache.get(playerDiscordId)
                ?.send(await this.scrimPendingService.getLobbyPendingEmbed(this.scrim));
        }

        const lobbyMessage = await this.discordClient.users.cache.get(this.scrim.authorDiscordId)
            ?.send(await this.scrimPendingService.getLobbyCollectionEmbed(this.scrim)) as Message;
        await this.scrimService.setLobbyMessage(this.scrim, lobbyMessage);

        this.collector.add(this.collectLobbyInfo, {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: lobbyMessage,
            timeout: 300000 // 5 minutes
        });
    }

    scrimOnEmpty = async (): Promise<void> => {
        const queueMessage = await this.scrimService.getTeammatesMessage(this.scrim);
        if (queueMessage) {
            if (queueMessage?.deletable) {
                await queueMessage.delete();
            }
        }
        await this.scrimManagerService.purgeScrim(this.scrim);
    }

    goToCollectTeammates = async (user: User): Promise<void> => {
        const queueMessage = await this.scrimService.getQueueMessage(this.scrim);
        if (!queueMessage) {return;}
        const teammatesMessage = await queueMessage.channel
            .send(`${user}, if you are queuing with a team, please ping your teammates now. Otherwise, ping yourself.`);

        await this.scrimService.setTeammatesMessage(this.scrim, teammatesMessage);
        this.collector.add(this.collectPingsAsPlayers, {
            collectorType: CollectorType.MESSAGE,
            collectorTarget: teammatesMessage,
            timeout: 30000 // 30 seconds
        });
    }

    goToCollectPlayersOrOnFull = async (reason?: string): Promise<void> => {
        const teammatesMessage = await this.scrimService.getTeammatesMessage(this.scrim);
        if (teammatesMessage) { 
            if (reason) {
                const reply = await teammatesMessage.channel
                    .send(`${teammatesMessage.mentions.members?.first()} ${reason}`);
                reply.delete({timeout: 5000});
            }
            if (teammatesMessage?.deletable) {
                await teammatesMessage.delete();
            }
        }
        
        if (await this.scrimService.isFull(this.scrim)) {
            await this.scrimOnFull();
            return;
        }
        if (await this.scrimService.isEmpty(this.scrim)) { 
            await this.scrimOnEmpty();
            return;
        }

        this.collector.add(this.collectPlayers, {
            collectorType: CollectorType.REACTION,
            collectorTarget: await this.scrimService.getQueueMessage(this.scrim),
            timeout: 3600000 // 1 hour
        });
    }

    collectReplays = async (message: Message): Promise<CollectorHelperFunctionOutput> => {
        if (!(this.scrim.playerDiscordIds.includes(message.author.id))) {
            return [CollectorHelperExitStatus.WAIT];
        }

        console.log(JSON.stringify(this.scrim, null, 2));

        // TODO: here is where logic for collecting enough replays goes
        // Would return success once enough replays are uploaded,
        // and waits otherwise
        await message.delete();
        const pendingMessage = await this.scrimService.getPendingMessage(this.scrim);
        if (pendingMessage?.deletable) {pendingMessage.delete();}
        const queueMessage = await this.scrimService.getQueueMessage(this.scrim);
        if (queueMessage?.deletable) {queueMessage.delete();}
        const setupMessage = await this.scrimService.getSetupMessage(this.scrim);
        if (setupMessage?.deletable) {setupMessage.delete();}
        return [CollectorHelperExitStatus.SUCCESS];
    }

    collectLobbyInfo = async (message: Message): Promise<CollectorHelperFunctionOutput> => { 
        if (!this.scrim.lobbyName) { 
            this.scrim.lobbyName = message.content;
            await (await this.scrimService.getLobbyMessage(this.scrim))
                ?.edit(await this.scrimPendingService.getLobbyCollectionEmbed(this.scrim));
            return [CollectorHelperExitStatus.WAIT];
        }

        if (!this.scrim.lobbyPass) {
            this.scrim.lobbyPass = message.content;
            await (await this.scrimService.getLobbyMessage(this.scrim))
                ?.edit(await this.scrimPendingService.getLobbyCollectionEmbed(this.scrim));
            return [CollectorHelperExitStatus.WAIT];
        }

        await (await this.scrimService.getLobbyMessage(this.scrim))
            ?.edit(await this.scrimPendingService.getLobbyCollectionEmbed(this.scrim));
        if (["yes", "ye", "y"].includes(message.content)) {
            await this.scrimOnLobbyInfo();
            return [CollectorHelperExitStatus.SUCCESS];
        }
        return [CollectorHelperExitStatus.FAIL];
    }

    collectPingsAsPlayers = async (message: Message): Promise<CollectorHelperFunctionOutput> => {
        if (message.author.id !==
            (await this.scrimService.getTeammatesMessage(this.scrim))?.mentions.members?.first()?.id) {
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
        
        if (players.length > await this.scrimService.getSpotsRemaining(this.scrim)) {
            await this.goToCollectPlayersOrOnFull("You pinged too many or too few players.");
            return [CollectorHelperExitStatus.SUCCESS];
        }

        for (const player of players) {
            await this.scrimService.addPlayer(this.scrim, player);
        }
        await (await this.scrimService.getQueueMessage(this.scrim))
            ?.edit(await this.scrimQueuingService.getQueuingEmbed(this.scrim));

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
                if (player.league !== (await this.scrimService.getAuthor(this.scrim)).league) {
                    await user.send("You may only join scrims of your own league.");
                    return [CollectorHelperExitStatus.WAIT];
                }
                if (this.scrimManagerService.isQueued(player.discordId)) {
                    await user.send("You may only join one scrim at a time.");
                    return [CollectorHelperExitStatus.WAIT];
                }

                switch (this.scrim.scrimType) {
                    // TODO: These types should default to collecting pinged players, instead of defaulting
                    case ScrimType.CASUAL:
                    case ScrimType.COMPETITIVE:       
                    default: {
                        if (await this.scrimService.addPlayer(this.scrim, player)) {
                            await user.send("You have joined a scrim.");
                            await (await this.scrimService.getQueueMessage(this.scrim))
                                ?.edit(await this.scrimQueuingService.getQueuingEmbed(this.scrim));
                        }
                    }
                }
                break;
            }

            case "🚫": {
                if (await this.scrimService.removePlayer(this.scrim, player)) {
                    await user.send("You have left a scrim.");
                    await (await this.scrimService.getQueueMessage(this.scrim))
                        ?.edit(await this.scrimQueuingService.getQueuingEmbed(this.scrim));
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
                    (await this.scrimService.getSetupMessage(this.scrim))?.reactions.removeAll();
                } catch {
                    console.log("Cannot remove DM reactions.");
                }

                (await this.scrimService.getSetupMessage(this.scrim))
                    ?.edit(await this.scrimSetupService.getCompleteEmbed(this.scrim));
                
                const queueMessage = await (await this.scrimChannelService.getScrimChannel())
                    .send(await this.scrimQueuingService.getInitEmbed());
                await this.scrimService.setQueueMessage(this.scrim, queueMessage);
                await this.scrimQueuingService.setupInitEmbed(queueMessage);
                await queueMessage.edit(await this.scrimQueuingService.getQueuingEmbed(this.scrim));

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
                await this.scrimService.setStatus(this.scrim, ScrimStatus.CREATED);
                if (!(await this.scrimManagerService.saveScrim(this.scrim))) {
                    return [CollectorHelperExitStatus.FAIL, "There was an error generating this scrim."];
                }

                (await this.scrimService.getSetupMessage(this.scrim))
                    ?.edit(await this.scrimSetupService.getConfirmationEmbed(this.scrim));
                this.collector.add(this.collectScrimConfirm, {
                    collectorType: CollectorType.REACTION,
                    collectorTarget: await this.scrimService.getSetupMessage(this.scrim),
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

        (await this.scrimService.getSetupMessage(this.scrim))
            ?.edit(await this.scrimSetupService.getSetupEmbed(this.scrim));
        return [CollectorHelperExitStatus.WAIT];
    }

    @Command("queue")
    @MLECommand()
    async queue(command: CommandMessage): Promise<void> {
        // this is a DM only command
        if (command.channel.type !== "dm") { return; }

        const player = await this.playerService.getPlayerByDiscordId(command.author.id);
        if (await this.scrimManagerService.isQueued(player.discordId)) {
            command.reply("You are already queued in another scrim.");
            return;
        }

        this.scrim = new Scrim(player);

        const setupMessage = await command.channel.send(await this.scrimSetupService.getInitEmbed());
        await this.scrimService.setSetupMessage(this.scrim, setupMessage);
        await this.scrimSetupService.setupInitEmbed(setupMessage);
        setupMessage.edit(await this.scrimSetupService.getSetupEmbed(this.scrim));

        this.collector = new MultiMessageCollectorHelper(command);
        this.collector.add(this.collectScrimSettings, {
            collectorType: CollectorType.REACTION,
            collectorTarget: setupMessage,
            timeout: 900000 // 15 minutes
        });

        this.collector.start();
    }

    @Command("killqueue")
    @MLECommand()
    async killQueue(command: CommandMessage): Promise<void> { 
        const scrim = await this.scrimManagerService.getScrim(command.author.id);
        if (scrim) {
            for (const playerDiscordId of scrim.playerDiscordIds) {
                const innerScrim = await this.scrimManagerService.getScrim(playerDiscordId);
                if (innerScrim) {await this.scrimManagerService.purgeScrim(innerScrim);}
            }
        }
    }
}