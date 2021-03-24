import { injectable } from "inversify";
import { Player } from "../../models/db/Player/Player.type";

export interface IWhiteHatService{

    /**
     * check white hat status of a given player
     * @param player an instance of player to check white hat status on
     * @returns Promise<boolean>: true if player is white hat, false otherwise
     */
    isWhiteHat(player: Player): Promise<boolean>

    /**
     * assign 'white hat' status to a given player
     * @param player an instance of a Player object that you want to assign 'white hat' status to
     * @returns Promise<void>
     */
    setWhiteHatStatus(player: Player): Promise<void>

    /**
     * removes 'white hat' status from a given player
     * @param player player to remove 'white hat' status from
     * @returns Promise<void>
     */
    removeWhiteHatStatus(player: Player): Promise<void>
}

injectable()
export class WhiteHatService implements IWhiteHatService{
    
    async isWhiteHat(player: Player): Promise<boolean>{ //Retrieve white hat status from database

        return true;
    }

    async setWhiteHatStatus(player: Player): Promise<void>{

        return;
    }

    async removeWhiteHatStatus(player: Player): Promise<void>{

        return;
    }
}