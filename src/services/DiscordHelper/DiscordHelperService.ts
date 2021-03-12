import {Client} from "@typeit/discord";
import {User, Message, TextChannel, MessageEmbed, MessageOptions} from "discord.js";
import {inject, injectable} from "inversify";
import {FranchiseStaff} from "../../models/db/Enums/FranchiseStaff";
import {Role as Slot} from "../../models/db/Enums/Role";
import {Player} from "../../models/db/Player/Player.type";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import {IPlayerService} from "../Player/PlayerService";
import {ITeamService} from "../Team/TeamService";
import {TYPES} from "../types";

export type SafeDmResolvable = string | MessageEmbed | MessageOptions;

export type PositionResolvable = string | number;

export type SlotResolvable = Slot | string | number;

export interface IDiscordHelperService {
    resolvePlayerId(playerIdentifier: string): Promise<Player>;

    resolvePosition(data: PositionResolvable): Promise<FranchiseStaff | undefined>;

    resolveSlot(data: SlotResolvable): Promise<Slot | undefined>;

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

    async resolvePosition(data: PositionResolvable): Promise<FranchiseStaff | undefined> {
        if (typeof data === "string") {
            data = data.toLowerCase();
        }
        switch (data) {
            case "f":
            case "fm":
            case "franchise":
            case "franchise manager":
            case FranchiseStaff.FRANCHISE_MANAGER:
                return FranchiseStaff.FRANCHISE_MANAGER;

            case "g":
            case "gm":
            case "general":
            case "general manager":
            case FranchiseStaff.GENERAL_MANAGER:
                return FranchiseStaff.GENERAL_MANAGER;

            case "a":
            case "agm":
            case "assistant":
            case "assistant general manager":
            case FranchiseStaff.ASSISTANT_GENERAL_MANAGER:
                return FranchiseStaff.FRANCHISE_MANAGER;

            case "c":
            case "captain":
            case FranchiseStaff.CAPTAIN:
                return FranchiseStaff.FRANCHISE_MANAGER;

            case "p":
            case "pr":
            case "pr support":
            case FranchiseStaff.PR_SUPPORT:
                return FranchiseStaff.FRANCHISE_MANAGER;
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
