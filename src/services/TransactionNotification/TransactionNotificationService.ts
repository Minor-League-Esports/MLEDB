import {injectable} from "inversify";
//import {TextChannel} from "discord.js";


export interface ITransactionNotificationService {
    //getTransactionChannel(): Promise<TextChannel>;
    updateTransactionChannel(message: string): Promise<void>;



}

@injectable()
export class TransactionNotificationService implements ITransactionNotificationService {

    // getTransactionChannel(): Promise<TextChannel>{
    //     const TransactionChannel = new TextChannel();
    //     return TransactionChannel;
    // }
    async updateTransactionChannel(message: string): Promise<void>{
        console.log(message);
    }

}