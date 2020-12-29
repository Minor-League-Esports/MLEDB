import { inject, injectable } from "inversify";
import { Platform } from "../../models/db/Enums/Platform";
import { PlayerAccount } from "../../models/db/PlayerAccount/PlayerAccount.type";
import { PsyonixApiResponse } from "../../models/internal/PsyonixApiResponse/PsyonixApiResponse.type";
import { IPlayerAccountService } from "../Player/PlayerAccountService";
import { IPsyonixService } from "../Psyonix/PsyonixService";
import { TYPES } from "../types";

export interface ISalaryCheckService {
    getAllAccountsAndSplit(platform: Platform, num?: number): Promise<Array<Array<PlayerAccount>>>;

    pingWithSplitOnFail(platform: Platform, array: Array<PlayerAccount>): Promise<void>;

    save(platform: Platform, response: PsyonixApiResponse): Promise<void>;

    log(platform: Platform, array: Array<PlayerAccount>): Promise<void>;
}

@injectable()
export class SalaryCheckService implements ISalaryCheckService {
    @inject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService;
    @inject(TYPES.PsyonixService) psyonixService: IPsyonixService;

    /**
     * Get all PlayerAccounts for a platform, and split it into arrays of num or fewer.
     * num defaults to 100 because that's the most a Psyonix post will accept.
     * @param platform 
     */
    async getAllAccountsAndSplit(platform: Platform, num: number = 100) {
        const accounts: Array<PlayerAccount> = await this.playerAccountService.getPlayerAccountsByPlatform(platform);
        const accountsArrays: Array<Array<PlayerAccount>> = [];
        while (accounts.length > 0) {
            let splice = accounts.splice(0, num);
            accountsArrays.push(splice);
        }
        return accountsArrays;
    }

    /**
     * The array needs to be 100 or fewer in length.
     * This function is recursive if the provided array has a broken tracker in it.
     * @param platform 
     * @param array 
     */
    async pingWithSplitOnFail(platform: Platform, array: Array<PlayerAccount>) {
        const psyonixApiResponse = await this.psyonixService.getResponseByPlayerAccounts(platform, array);

        switch (psyonixApiResponse.status) {

            // ping is successful, save the response
            case 200:
                this.save(platform, psyonixApiResponse);
                return;

            // ping has at least 1 bad tracker in it
            case 400:
                // if there is more than 1 tracker in the array, split it and try again
                if (array.length > 1) {
                    const arr1 = array.splice(0, Math.ceil(array.length / 2));
                    const arr2 = array.splice(0, array.length);
                    this.pingWithSplitOnFail(platform, arr1);
                    this.pingWithSplitOnFail(platform, arr2);
                    return;
                }

            // fall-through 
            // We fall through because the only 400 case we care about returns.
            // if that doesn't return, we need to log it, along with all other remaining cases.
            default:
                this.log(platform, array);
                return;
        }
    }

    async save(platform: Platform, response: PsyonixApiResponse) {

        // TODO: save the responses somewhere
        // I have no idea where this information belongs

        /**
         * If I had to guess, saving a check probably looks like this:
         * 
         * for each PsyonixApiUser in PsyonixApiResponse
         * get the PlayerAccount associated with either the userId or userName
         * then save the PsyonixApiPlayerSkills to the PlayerAccount with a timestamp 
         */

        console.log("You saved a salary check!");
    }

    async log(platform: Platform, array: Array<PlayerAccount>) {

        // TODO: log responses that didn't work somewhere
        // I have no idea where this information belongs
        // This likely depends on the discord logging framework

        console.log("You logged a salary check!");
    }
}