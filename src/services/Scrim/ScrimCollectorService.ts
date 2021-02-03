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
import { ISeasonService } from "../Season/SeasonService";

export interface IScrimCollectorService {
    collectScrimSettings(reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput>;

    confirmScrimSettings(reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput>;

    collectPlayer(reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput>;

    collectPings(message: Message): Promise<CollectorHelperFunctionOutput>;

    collectLobbyInfo(message: Message): Promise<CollectorHelperFunctionOutput>;

    collectReplays(message: Message): Promise<CollectorHelperFunctionOutput>;
}

@injectable()
export class ScrimCollectorService implements IScrimCollectorService {
    @inject(TYPES.ScrimInteralService) scrimInternalService: IScrimInternalService;
    @inject(TYPES.ScrimSetupService) scrimSetupService: IScrimSetupService;
    @inject(TYPES.ScrimQueuingService) scrimQueuingService: IScrimQueuingService;
    @inject(TYPES.ScrimPendingService) scrimPendingService: IScrimPendingService;
    @inject(TYPES.ScrimManagerService) scrimManagerService: IScrimManagerService;
    @inject(TYPES.SeasonService) seasonService: ISeasonService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    collectScrimSettings = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        if (reaction.message.channel.type !== "dm") {await reaction.users.remove(user.id);}
        const scrim = await this.scrimManagerService.getScrimBySnowflake(reaction.message.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        switch (reaction.emoji.name) {
            case "✅": {
                return [CollectorHelperExitStatus.SUCCESS];
            }

            case "🚫":
                return [CollectorHelperExitStatus.FAIL, "Setup cancelled."];

            case "2️⃣":
                await this.scrimInternalService.setMode(scrim, Mode.DOUBLES);
                break;

            case "3️⃣":
                await this.scrimInternalService.setMode(scrim, Mode.STANDARD);
                break;

            case "5️⃣":
                await this.scrimInternalService.setNumGames(scrim, 5);
                break;

            case "7️⃣":
                await this.scrimInternalService.setNumGames(scrim, 7);
                break;

            case "🤝":
                await this.scrimInternalService.setType(scrim, ScrimType.CASUAL);
                break;

            case "💪":
                if (await this.seasonService.getCurrentSeason()) {
                    await this.scrimInternalService.setType(scrim, ScrimType.COMPETITIVE);
                }
                break;

            case "🔠":
                await this.scrimInternalService.setType(scrim, ScrimType.ROUND_ROBIN);
                break;

            case "1️⃣":
                await this.scrimInternalService.setMode(scrim, Mode.SOLO);
                break;
        }

        (await this.scrimInternalService.getSetupMessage(scrim))
            ?.edit(await this.scrimSetupService.getSetupEmbed(scrim));
        return [CollectorHelperExitStatus.WAIT];
    }

    confirmScrimSettings = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => { 
        if (reaction.message.channel.type !== "dm") {await reaction.users.remove(user.id);}
        const scrim = await this.scrimManagerService.getScrimBySnowflake(reaction.message.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        switch (reaction.emoji.name) {
            case "☑️": {
                return [CollectorHelperExitStatus.SUCCESS];
            }

            case "🚫":
                return [CollectorHelperExitStatus.FAIL, "Setup cancelled."];
        }

        return [CollectorHelperExitStatus.WAIT];
    }

    collectPlayer = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        if (reaction.message.channel.type !== "dm") {await reaction.users.remove(user.id);}

        const scrim = await this.scrimManagerService.getScrimBySnowflake(reaction.message.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        const player = await this.playerService.getPlayerByDiscordId(user.id);
        switch (reaction.emoji.name) {
            case "✅": {
                if (await this.scrimManagerService.isQueued(player.discordId)) {
                    await user.send(await this.scrimQueuingService.getReasonEmbed(scrim, "You may only join one scrim at a time.", false));
                    return [CollectorHelperExitStatus.WAIT];
                }
                if (player.league !== (await this.scrimInternalService.getAuthor(scrim)).league) {
                    await user.send(await this.scrimQueuingService.getReasonEmbed(scrim, "You may only join scrims of your own league.", false));
                    return [CollectorHelperExitStatus.WAIT];
                }

                switch (scrim.scrimType) {
                    // TODO: These types should default to collecting pinged players, instead of defaulting
                    case ScrimType.CASUAL:
                    case ScrimType.COMPETITIVE:
                    default: {
                        if (await this.scrimInternalService.addPlayer(scrim, player)) {
                            await user.send(await this.scrimQueuingService.getReasonEmbed(scrim, "You have joined this scrim."));
                        }
                    }
                }
                break;
            }
                
            case "☑️": {
                switch (scrim.scrimType) {
                    // TODO: These types should default to collecting pinged players, instead of defaulting
                    case ScrimType.CASUAL:
                    case ScrimType.COMPETITIVE: {
                        if (await this.scrimInternalService.isQueued(scrim, player)) {
                            await user.send(await this.scrimQueuingService.getReasonEmbed(scrim, "You may only join one scrim at a time.", false));
                            return [CollectorHelperExitStatus.WAIT];
                        }
                        
                        if (await this.scrimInternalService.addPlayer(scrim, player)) {
                            await user.send(await this.scrimQueuingService.getReasonEmbed(scrim, "You have joined this scrim."));
                            await this.scrimInternalService.setPicksTeammates(scrim, player);
                        }
                        break;
                    }
                        
                    default: {
                        break;
                    }
                }
                break;
            }

            case "🚫": {
                if (await this.scrimInternalService.isQueued(scrim, player)) {
                    await this.scrimInternalService.removePlayer(scrim, player);
                    await user.send(await this.scrimQueuingService.getReasonEmbed(scrim, "You have left this scrim."));
                }
                break;
            }
                
            case "😄":
                // TODO: Delete this after testing is done.
                // Manual override for Riz to add something via ping
                if (player.mleid === 10456) {
                    await this.scrimInternalService.setPicksTeammates(scrim, player);
                }
                break;
        }
        
        return [CollectorHelperExitStatus.SUCCESS];
    }

    collectPings = async (message: Message): Promise<CollectorHelperFunctionOutput> => { 
        const scrim = await this.scrimManagerService.getScrimBySnowflake(message.author.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}
        if (message.deletable) {message.delete();}

        const mentionIds = message.mentions.members?.map(e => e.id);
        if (!mentionIds || !mentionIds.length) {
            message.channel.send("I couldn't figure out who you pinged.")
                .then(m => {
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
            message.channel.send("You pinged somebody who is not a player or Free Agent.")
                .then(m => {
                    if (m.deletable) {m.delete({timeout: 5000});}
                });
            return [CollectorHelperExitStatus.SUCCESS];
        }

        if (players.length > await this.scrimInternalService.getSpotsRemaining(scrim)) {
            message.channel.send("You pinged too many or too few players.")
                .then(m => {
                    if (m.deletable) {m.delete({timeout: 5000});}
                });
            return [CollectorHelperExitStatus.SUCCESS];
        }

        if (await this.scrimInternalService.addPlayers(scrim, players)) {
            await (await this.scrimInternalService.getQueueMessage(scrim))
                ?.edit(await this.scrimQueuingService.getQueuingEmbed(scrim));
        }
        
        return [CollectorHelperExitStatus.SUCCESS];
    }

    collectLobbyInfo = async (message: Message): Promise<CollectorHelperFunctionOutput> => {
        const scrim = await this.scrimManagerService.getScrimBySnowflake(message.author.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        if (!scrim.lobbyName) {
            await this.scrimInternalService.setLobbyName(scrim, message.content);
            await (await this.scrimInternalService.getLobbyMessage(scrim))
                ?.edit(await this.scrimPendingService.getLobbyCollectionEmbed(scrim));
            return [CollectorHelperExitStatus.WAIT];
        }

        if (!scrim.lobbyPass) {
            await this.scrimInternalService.setLobbyPass(scrim, message.content);
            await (await this.scrimInternalService.getLobbyMessage(scrim))
                ?.edit(await this.scrimPendingService.getLobbyCollectionEmbed(scrim));
            return [CollectorHelperExitStatus.WAIT];
        }

        await (await this.scrimInternalService.getLobbyMessage(scrim))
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