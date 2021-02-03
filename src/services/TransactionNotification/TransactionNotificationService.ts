import {inject, injectable} from "inversify";
import {IChannelMapService} from "../ChannelMap/ChannelMapService";
import {TYPES} from "../types";
import {Client, TextChannel} from "discord.js";
import {ChannelType} from "../../models/db/Enums/ChannelType";


export interface ITransactionNotificationService {
    getTransactionChannel(): Promise<TextChannel>;
    updateTransactionChannel(message: string): Promise<void>;



}

@injectable()
export class TransactionNotificationService implements ITransactionNotificationService {
    @inject(TYPES.DiscordClient) client: Client;
    @inject(TYPES.ChannelMapService) channelMapService: IChannelMapService;

    async getTransactionChannel(): Promise<TextChannel>{
        const transactionChannelID = await this.channelMapService.getChannelIdByType(ChannelType.TRANSACTIONS);
        const transactionChannel: TextChannel = await this.client.channels.fetch(transactionChannelID) as TextChannel;
        return transactionChannel;
    }
    async updateTransactionChannel(message: string): Promise<void>{
        const transactionChannel = await this.getTransactionChannel();
        await transactionChannel.send(message);
    }

}