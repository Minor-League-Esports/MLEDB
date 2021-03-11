import {User, Message, TextChannel, MessageEmbed, MessageOptions} from "discord.js";
import {inject, injectable} from "inversify";
import {Player} from "../../models/db/Player/Player.type";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import {IPlayerService} from "../Player/PlayerService";
import {TYPES} from "../types";

export type SafeDmResolvable = string | MessageEmbed | MessageOptions;

export interface IDiscordHelperService {
    resolvePlayerId(playerIdentifier: string): Promise<Player>;

    /**
     * Attempt to send a message to a discord user.
     * If it fails, attempt to send the provided fallback message to the provided fallback channel.
     * Useful for catching users who have bot DMs disabled.
     */
    safeDm(user: User, msg: SafeDmResolvable, fallback?: SafeDmFallbackOpts): Promise<SafeDmResponse>;
}

@injectable()
export class DiscordHelperService implements IDiscordHelperService {
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @inject(TYPES.PlayerService) playerService: IPlayerService;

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
}

export abstract class SafeDmFallbackOpts {
    channel: TextChannel;
    message: SafeDmResolvable;
}

export abstract class SafeDmResponse {
    success: boolean;
    user: User;
    message?: Message;
}
