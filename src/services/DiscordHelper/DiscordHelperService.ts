import {Client} from "@typeit/discord";
import {User, Message, TextChannel, MessageEmbed, MessageOptions, Guild} from "discord.js";
import {inject, injectable} from "inversify";
import {Role as Slot} from "../../models/db/Enums/Role";
import {Player} from "../../models/db/Player/Player.type";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import {IPlayerService} from "../Player/PlayerService";
import {ITeamService} from "../Team/TeamService";
import {TYPES} from "../types";
import {KnownServers} from "../../models/internal/KnownServers";

export type SafeDmResolvable = string | MessageEmbed | MessageOptions;

export type SlotResolvable = Slot | string | number;

export interface IDiscordHelperService {
    resolvePlayerId(playerIdentifier: string): Promise<Player>;

    resolveSlot(data: SlotResolvable): Promise<Slot | undefined>;

    /**
     * Attempt to send a message to a discord user.
     * If it fails, attempt to send the provided fallback message to the provided fallback channel.
     * Useful for catching users who have bot DMs disabled.
     */
    safeDm(user: User, msg: SafeDmResolvable, fallback?: SafeDmFallbackOpts): Promise<SafeDmResponse>;

    /**
     * Because the bot operates in a number of places, we need to identify which is the "main" one
     *  This works via a tier list right now, if the current identity is in MLE Main, use that, if Beta, use that
     *      else use the dev server.
     */
    getMainServer(): Promise<Guild>;
}

@injectable()
export class DiscordHelperService implements IDiscordHelperService {
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @inject(TYPES.DiscordClient) discordClient: Client;
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.TeamService) teamService: ITeamService;

    async resolvePlayerId(playerIdentifier: string): Promise<Player>{
        if(playerIdentifier.length === 5) {
            // MLEID
            return this.playerService.getPlayerByMLEID(Number.parseInt(playerIdentifier), false);
        } else if (playerIdentifier.startsWith("<@")) {
            // DiscordID
            return this.playerService.getPlayerByDiscordId(
                playerIdentifier
                    .substring(2)
                    .substring(0,playerIdentifier.length-1)
            );
        } else {
            throw new Error("Invalid Player Identifier!");
        }
    }

    async resolveSlot(data: SlotResolvable): Promise<Slot | undefined> {
        if (typeof data === "string") {
            data = data.toLowerCase();
        }
        switch (data) {
            case 0:
            case "none":
                return Slot.NONE;
            
            case 1:
            case "a":
            case "playera":
            case Slot.PlayerA:
                return Slot.PlayerA;

            case 2:
            case "b":
            case "playerb":
            case Slot.PlayerB:
                return Slot.PlayerB;

            case 3:
            case "c":
            case "playerc":
            case Slot.PlayerC:
                return Slot.PlayerC;

            case 4:
            case "d":
            case "playerd":
            case Slot.PlayerD:
                return Slot.PlayerD;

            case 5:
            case "e":
            case "playere":
            case Slot.PlayerE:
                return Slot.PlayerE;

            case 6:
            case "f":
            case "playerf":
            case Slot.PlayerF:
                return Slot.PlayerF;

            case 7:
            case "g":
            case "playerg":
            case Slot.PlayerG:
                return Slot.PlayerG;

            case 8:
            case "h":
            case "playerh":
            case Slot.PlayerH:
                return Slot.PlayerH;
        }
    }

    private async sendMessage(target: User | TextChannel, msg: SafeDmResolvable): Promise<Message> {
        return typeof msg === "string" || msg instanceof MessageEmbed
            ? target.send(msg)
            : target.send(msg.content, {embed: msg.embed});
    }

    async safeDm(user: User, msg: SafeDmResolvable, fallback?: SafeDmFallbackOpts): Promise<SafeDmResponse> {
        try {
            return {
                success: true,
                user: user,
                message: await this.sendMessage(user, msg)
            };
        }
        catch (e) {
            await this.dls.reportException(e, `Failed to send DM to ${user.tag}`);
            if (fallback) {
                try {
                    return {
                        success: false,
                        user: user,
                        message: await this.sendMessage(fallback.channel, fallback.message)
                    };
                }
                catch (e) {
                    await this.dls.reportException(e, `Failed to utilize ${fallback.channel} as fallback for DMing ${user.tag}`);
                    return {
                        success: false,
                        user: user
                    };
                }
            }
            else {
                return {
                    success: false,
                    user: user
                };
            }
        }
    }

    async getMainServer(): Promise<Guild> {
        const allServers = this.discordClient.guilds.cache.map(g => g.id);
        // TODO: Make this a function
        if(allServers.includes(KnownServers.MLE_MAIN)) {
            return await this.discordClient.guilds.fetch(KnownServers.MLE_MAIN);
        } else if (allServers.includes(KnownServers.MLE_BETA)) {
            return await this.discordClient.guilds.fetch(KnownServers.MLE_BETA);
        } else if (allServers.includes(KnownServers.MLE_DEV)) {
            return this.discordClient.guilds.fetch(KnownServers.MLE_DEV);
        }
        throw new Error("Did not find any expected servers!");

    }
}

export interface SafeDmFallbackOpts {
    channel: TextChannel;
    message: SafeDmResolvable;
}

export interface SafeDmResponse {
    success: boolean;
    user: User;
    message?: Message;
}
