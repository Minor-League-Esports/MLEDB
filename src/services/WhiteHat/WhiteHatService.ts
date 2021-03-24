import { injectable } from "inversify";
import { Player } from "../../models/db/Player/Player.type";

export interface IWhiteHatService{
    /**
     * check white hat status of a given player
     * @param player an instance of player to check white hat status on
     * @returns Promise<boolean>: true if player is white hat, false otherwise
     */
    isWhiteHat(player: Player): Promise<boolean>
}

@injectable()
export class WhiteHatService implements IWhiteHatService{
    //hardcoding discord ids of white hat users
    whiteHats: string[] = [];
    async isWhiteHat(player: Player): Promise<boolean>{ //Retrieve white hat status from database
        return this.whiteHats.includes(player.discordId);
    }
}