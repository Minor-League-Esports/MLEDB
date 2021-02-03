import {Client, Message, MessageReaction, User} from "discord.js";
import {inject, injectable} from "inversify";
import {CollectorHelperFunctionOutput, CollectorHelperExitStatus} from "../../bot/helpers/CollectorHelpers";
import {Mode, modeToInt, modeToString} from "../../models/db/Enums/Mode";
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
    @inject(TYPES.DiscordClient) discordClient: Client;

    collectScrimSettings = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        if (reaction.message.channel.type !== "dm") {await reaction.users.remove(user.id);}
        const scrim = await this.scrimManagerService.getScrimBySnowflake(reaction.message.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        switch (reaction.emoji.name) {
            case "✅": {
                await this.scrimInternalService.setConfirmSettings(scrim);
                break;
            }

            case "🚫":
                await this.scrimInternalService.setCancel(scrim, "You have cancelled this scrim initialization.");
                break;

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

        return [CollectorHelperExitStatus.SUCCESS];
    }

    confirmScrimSettings = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => { 
        if (reaction.message.channel.type !== "dm") {await reaction.users.remove(user.id);}
        const scrim = await this.scrimManagerService.getScrimBySnowflake(reaction.message.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        switch (reaction.emoji.name) {
            case "☑️": {
                await this.scrimInternalService.clearConfirmSettings(scrim);
                return [CollectorHelperExitStatus.SUCCESS];
            }

            case "🚫":
                await this.scrimInternalService.setCancel(scrim, "You have cancelled this scrim initialization.");
                return [CollectorHelperExitStatus.SUCCESS];
        }

        return [CollectorHelperExitStatus.WAIT];
    }

    collectPlayer = async (reaction: MessageReaction, user: User): Promise<CollectorHelperFunctionOutput> => {
        if (reaction.message.channel.type !== "dm") {await reaction.users.remove(user.id);}

        const scrim = await this.scrimManagerService.getScrimBySnowflake(reaction.message.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}

        await this.scrimInternalService.setLastReactor(scrim, user.id);

        const player = await this.playerService.getPlayerByDiscordId(user.id);
        switch (reaction.emoji.name) {
            case "✅": {
                if (await this.scrimManagerService.isQueued(player.discordId)) {
                    await user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You may only join one scrim at a time.", false));
                    return [CollectorHelperExitStatus.WAIT];
                }
                if (player.league !== (await this.scrimInternalService.getAuthor(scrim)).league) {
                    await user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You may only join scrims of your own league.", false));
                    return [CollectorHelperExitStatus.WAIT];
                }

                switch (scrim.scrimType) {
                    // TODO: These types should default to collecting pinged players, instead of defaulting
                    case ScrimType.CASUAL:
                    case ScrimType.COMPETITIVE:
                    default: {
                        if (await this.scrimInternalService.addPlayer(scrim, player)) {
                            await user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You have joined this scrim."));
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
                        if (await this.scrimManagerService.isQueued(player.discordId)) {
                            await user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You may only join one scrim at a time.", false));
                            return [CollectorHelperExitStatus.WAIT];
                        }
                        if (player.league !== (await this.scrimInternalService.getAuthor(scrim)).league) {
                            await user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You may only join scrims of your own league.", false));
                            return [CollectorHelperExitStatus.WAIT];
                        }

                        await this.scrimInternalService.setCollectPingsFrom(scrim, player);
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
                    await user.send(await this.scrimQueuingService.getGenericEmbed(scrim, "You have left this scrim."));
                    
                    const teammates = await this.scrimInternalService.getTeamQueueByPlayer(scrim, player);
                    if (teammates) { 
                        for (const teammate of teammates) {
                            this.discordClient.users.cache.get(teammate.discordId)
                                ?.send(await this.scrimQueuingService.getGenericEmbed(
                                    scrim,
                                    "Your team has been removed from your scrim because one of your teammates left."
                                ));
                            await this.scrimInternalService.removePlayer(scrim, teammate);
                        }
                        await this.scrimInternalService.removeTeamQueueByPlayer(scrim, player);
                    }
                }
                break;
            }
                
            case "😄":
                // TODO: Delete this after testing is done.
                // Manual override for Riz to add something via ping
                if (player.mleid === 10456) {
                    await this.scrimInternalService.setCollectPingsFrom(scrim, player);
                }
                break;
        }
        
        return [CollectorHelperExitStatus.SUCCESS];
    }

    collectPings = async (message: Message): Promise<CollectorHelperFunctionOutput> => { 
        const scrim = await this.scrimManagerService.getScrimBySnowflake(message.author.id);
        if (!scrim) {return [CollectorHelperExitStatus.WAIT];}
        if (message.deletable) {message.delete();}

        await this.scrimInternalService.setLastReactor(scrim, message.author.id);

        // If we fail to understand any of the mentions, don't accept anyone.
        const mentionIds = message.mentions.members?.map(e => e.id);
        if (!mentionIds || !mentionIds.length) {
            message.reply("I couldn't figure out who you pinged.")
                .then(m => {
                    if (m.deletable) {m.delete({timeout: 5000});}
                });
            return [CollectorHelperExitStatus.SUCCESS];
        }
        if (!(await this.scrimManagerService.isQueued(message.author.id))) {
            mentionIds.push(message.author.id);
        }

        // If anyone is already queued, don't accept anyone.
        const isQueued = await Promise.all([
            ...(mentionIds.map(async id => await this.scrimManagerService.isQueued(id)))
        ]);
        if (isQueued.some(e => e)) {
            message.reply("You pinged somebody who is already queued in a scrim.")
                .then(m => {
                    if (m.deletable) {m.delete({timeout: 5000});}
                });
            return [CollectorHelperExitStatus.SUCCESS];
        }

        // If there are too few remaining spots, don't accept anyone.
        if (mentionIds.length > await this.scrimInternalService.getSpotsRemaining(scrim)) {
            message.reply(`There aren't enough spots left for ${mentionIds.length} more player(s).`)
                .then(m => {
                    if (m.deletable) {m.delete({timeout: 5000});}
                });
            return [CollectorHelperExitStatus.SUCCESS];
        }

        // If there are too many pings for one team, don't accept anyone.
        if (mentionIds.length > modeToInt(scrim.mode)) {
            message.reply(`You pinged too many teammates for ${modeToString(scrim.mode)}.`)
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
            message.reply("You pinged somebody who is not a player or Free Agent.")
                .then(m => {
                    if (m.deletable) {m.delete({timeout: 5000});}
                });
            return [CollectorHelperExitStatus.SUCCESS];
        }

        await this.scrimInternalService.addPlayers(scrim, players);
        await this.scrimInternalService.addTeamQueue(scrim, players);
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