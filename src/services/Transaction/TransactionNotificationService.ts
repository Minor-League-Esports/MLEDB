import {inject, injectable} from "inversify";
import {IChannelMapService} from "../ChannelMap/ChannelMapService";
import {TYPES} from "../types";
import {Client, TextChannel} from "discord.js";
import {ChannelType} from "../../models/db/Enums/ChannelType";
import {Team} from "../../models/db/Team/Team.type";
import {Player} from "../../models/db/Player/Player.type";
import {Unicode} from "../../models/db/Enums/Unicode";
import {LeagueEmoji} from "../../models/internal/Emojis";


export interface ITransactionNotificationService {
    getTransactionChannel(): Promise<TextChannel>;

    sendTransactionNotification(message: string): Promise<void>;

    getTransactionVerbiage(player: Player, oldTeam: Team, newTeam: Team): string;
}

@injectable()
export class TransactionNotificationService implements ITransactionNotificationService {
    @inject(TYPES.DiscordClient) client: Client;
    @inject(TYPES.ChannelMapService) channelMapService: IChannelMapService;

    async getTransactionChannel(): Promise<TextChannel>{
        const transactionChannelID = await this.channelMapService.getChannelIdByType(ChannelType.TRANSACTIONS);
        return await this.client.channels.fetch(transactionChannelID) as TextChannel;
    }

    async sendTransactionNotification(message: string): Promise<void>{
        const transactionChannel = await this.getTransactionChannel();
        await transactionChannel.send(message);
    }

    getTransactionVerbiage(player: Player, oldTeam: Team, newTeam: Team): string {
        const leagueEmoji = LeagueEmoji[player.league];
        const oldTeamEmoji = oldTeam?.branding?.discordEmojiId ?? Unicode.MONEY_WITH_WINGS;
        switch (newTeam.name) {
            case "RFA":
                return `${leagueEmoji}${oldTeamEmoji} <@${player.discordId}> has been placed on RFA.`;
            case "FA":
                return `${leagueEmoji}${oldTeamEmoji} <@${player.discordId}> has been released to FA.`;
            case "Waivers":
                return `${leagueEmoji}${oldTeamEmoji} <@${player.discordId}> has been placed on the Waiver Wire.`;
            default:
                return `${leagueEmoji}${oldTeamEmoji}${newTeam?.branding?.discordEmojiId} <@${player.discordId}> has been signed to ${newTeam.name} from ${oldTeam.name}`;
        }
    }
}
