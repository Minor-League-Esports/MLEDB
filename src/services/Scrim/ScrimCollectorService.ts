import {Message, MessageReaction, User} from "discord.js";
import {inject, injectable} from "inversify";
import {CollectorHelperFunctionOutput, CollectorHelperExitStatus} from "../../bot/helpers/CollectorHelpers";
import {Mode} from "../../models/db/Enums/Mode";
import {ScrimType} from "../../models/internal/Scrim/ScrimType";
import {IPlayerService} from "../Player/PlayerService";
import {TYPES} from "../types";
import {IScrimManagerService} from "./ScrimManagerService";
import {IScrimPendingService} from "./ScrimPendingService";
import {IScrimQueuingService} from "./ScrimQueuingService";
import {IScrimInternalService} from "./ScrimInternalService";
import {IScrimSetupService} from "./ScrimSetupService";

export interface IScrimCollectorService {
    collectScrimSettings(reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput>;

    confirmScrimSettings(reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput>;

    collectPlayer(reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput>;

    collectPingsAsPlayers(message: Message): Promise<CollectorHelperFunctionOutput>;

    collectLobbyInfo(message: Message): Promise<CollectorHelperFunctionOutput>;

    collectReplays(message: Message): Promise<CollectorHelperFunctionOutput>;
}

@injectable()
export class ScrimCollectorService implements IScrimCollectorService {
    @inject(TYPES.ScrimInteralService) scrimService: IScrimInternalService;
    @inject(TYPES.ScrimSetupService) scrimSetupService: IScrimSetupService;
    @inject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    @inject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    collectScrimSettings = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        if (reaction.message.channel.type !== "dm") {await reaction.users.remove(user.id);}
        const scrim = await this.scrimManagerService.getScrimBySnowflake(reaction.message.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        switch (reaction.emoji.name) {
            case "✅": {
                (await this.scrimService.getSetupMessage(scrim))
                    ?.edit(await this.scrimSetupService.getConfirmationEmbed(scrim));
                return [CollectorHelperExitStatus.SUCCESS];
            }

            case "🚫":
                return [CollectorHelperExitStatus.FAIL, "Setup cancelled."];

            case "2️⃣":
                await this.scrimService.setMode(scrim, Mode.DOUBLES);
                break;

            case "3️⃣":
                await this.scrimService.setMode(scrim, Mode.STANDARD);
                break;

            case "5️⃣":
                await this.scrimService.setNumGames(scrim, 5);
                break;

            case "7️⃣":
                await this.scrimService.setNumGames(scrim, 7);
                break;

            case "🤝":
                await this.scrimService.setType(scrim, ScrimType.CASUAL);
                break;

            case "💪":
                await this.scrimService.setType(scrim, ScrimType.COMPETITIVE);
                break;

            case "🔠":
                await this.scrimService.setType(scrim, ScrimType.ROUND_ROBIN);
                break;

            case "1️⃣":
                await this.scrimService.setMode(scrim, Mode.SOLO);
                break;
        }

        (await this.scrimService.getSetupMessage(scrim))
            ?.edit(await this.scrimSetupService.getSetupEmbed(scrim));
        return [CollectorHelperExitStatus.WAIT];
    }

    confirmScrimSettings = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => { 
        if (reaction.message.channel.type !== "dm") {await reaction.users.remove(user.id);}
        const scrim = await this.scrimManagerService.getScrimBySnowflake(reaction.message.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        switch (reaction.emoji.name) {
            case "✅": {
                try {
                    (await this.scrimService.getSetupMessage(scrim))?.reactions.removeAll();
                } catch {
                    console.log("Cannot remove DM reactions.");
                }
                return [CollectorHelperExitStatus.SUCCESS];

            }

            case "🚫":
                return [CollectorHelperExitStatus.FAIL, "Setup cancelled."];
        }

        return [CollectorHelperExitStatus.WAIT];
    }

    collectPlayer = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        if (reaction.message.channel.type !== "dm") {await reaction.users.remove(user.id);}

        console.log("HELLO I AM PLAYER COLLECTOR");

        const scrim = await this.scrimManagerService.getScrimBySnowflake(reaction.message.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        console.log("HELLO I AM PLAYER COLLECTOR ALSO");

        const player = await this.playerService.getPlayerByDiscordId(user.id);
        switch (reaction.emoji.name) {
            case "✅": {
                if (await this.scrimManagerService.isQueued(player.discordId)) {
                    await user.send("You may only join one scrim at a time.");
                    return [CollectorHelperExitStatus.WAIT];
                }
                if (player.league !== (await this.scrimService.getAuthor(scrim)).league) {
                    await user.send("You may only join scrims of your own league.");
                    return [CollectorHelperExitStatus.WAIT];
                }

                switch (scrim.scrimType) {
                    // TODO: These types should default to collecting pinged players, instead of defaulting
                    case ScrimType.CASUAL:
                    case ScrimType.COMPETITIVE:
                    default: {
                        if (await this.scrimService.addPlayer(scrim, player)) {
                            await user.send("You have joined a scrim.");
                            await (await this.scrimService.getQueueMessage(scrim))
                                ?.edit(await this.scrimQueuingService.getQueuingEmbed(scrim));
                        }
                    }
                }
                break;
            }

            case "🚫": {
                if (await this.scrimService.removePlayer(scrim, player)) {
                    await user.send("You have left a scrim.");
                    await (await this.scrimService.getQueueMessage(scrim))
                        ?.edit(await this.scrimQueuingService.getQueuingEmbed(scrim));
                }
                break;
            }
                
            case "😄":
                // TODO: Delete this after testing is done.
                // Manual override for Riz to add something via ping
                if (player.mleid === 10456) {
                    await this.scrimService.setPicksTeammates(scrim, player);
                }
                break;
        }
        
        return [CollectorHelperExitStatus.SUCCESS];
    }

    collectPingsAsPlayers = async (message: Message): Promise<CollectorHelperFunctionOutput> => { 
        console.log("HI HELLO I AM COLLECTOR");
        const scrim = await this.scrimManagerService.getScrimBySnowflake(message.author.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        console.log("HI HELLO I AM COLLECTOR AGAIN");
        if (message.author.id !== (await this.scrimService.getPicksTeammates(scrim))?.discordId) {
            return [CollectorHelperExitStatus.WAIT];
        }
        if (message.deletable) {await message.delete();}

        console.log("HI HELLO I AM COLLECTOR A THRID TIME");
        const mentionIds = message.mentions.members?.map(e => e.id);
        if (!mentionIds || !mentionIds.length) {
            message.channel.send("I couldn't figure out who you pinged.").then(m => {
                if (m.deletable) {m.delete({timeout: 5000});}
            });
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
            message.channel.send("You pinged somebody who is not a player or Free Agent.").then(m => {
                if (m.deletable) {m.delete({timeout: 5000});}
            });
            return [CollectorHelperExitStatus.SUCCESS];
        }

        if (players.length > await this.scrimService.getSpotsRemaining(scrim)) {
            message.channel.send("You pinged too many or too few players.").then(m => {
                if (m.deletable) {m.delete({timeout: 5000});}
            });
            return [CollectorHelperExitStatus.SUCCESS];
        }

        if (await this.scrimService.addPlayers(scrim, players)) {
            await (await this.scrimService.getQueueMessage(scrim))
                ?.edit(await this.scrimQueuingService.getQueuingEmbed(scrim));
        }
        
        return [CollectorHelperExitStatus.SUCCESS];
    }

    collectLobbyInfo = async (message: Message): Promise<CollectorHelperFunctionOutput> => {
        const scrim = await this.scrimManagerService.getScrimBySnowflake(message.author.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        if (!scrim.lobbyName) {
            scrim.lobbyName = message.content;
            await (await this.scrimService.getLobbyMessage(scrim))
                ?.edit(await this.scrimPendingService.getLobbyCollectionEmbed(scrim));
            return [CollectorHelperExitStatus.WAIT];
        }

        if (!scrim.lobbyPass) {
            scrim.lobbyPass = message.content;
            await (await this.scrimService.getLobbyMessage(scrim))
                ?.edit(await this.scrimPendingService.getLobbyCollectionEmbed(scrim));
            return [CollectorHelperExitStatus.WAIT];
        }

        await (await this.scrimService.getLobbyMessage(scrim))
            ?.edit(await this.scrimPendingService.getLobbyCollectionEmbed(scrim));
        if (["yes", "ye", "y"].includes(message.content)) {
            return [CollectorHelperExitStatus.SUCCESS];
        }
        return [CollectorHelperExitStatus.FAIL];
    }

    collectReplays = async (message: Message): Promise<CollectorHelperFunctionOutput> => {
        const scrim = await this.scrimManagerService.getScrimBySnowflake(message.author.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        if (!(scrim.playerDiscordIds.includes(message.author.id))) {
            return [CollectorHelperExitStatus.WAIT];
        }

        // TODO: here is where logic for collecting enough replays goes
        // Would return success once enough replays are uploaded,
        // and waits otherwise
        
        await message.delete();
        return [CollectorHelperExitStatus.SUCCESS];
    }
}