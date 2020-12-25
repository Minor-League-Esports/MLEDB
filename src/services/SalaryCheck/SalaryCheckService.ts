import { inject, injectable } from "inversify";
import { Platform } from "../../models/db/Enums/Platform";
import { PlayerAccount } from "../../models/db/PlayerAccount/PlayerAccount.type";
import { PsyonixApiResponse } from "../../models/internal/PsyonixApiResponse/PsyonixApiResponse.type";
import { IPlayerAccountService } from "../Player/PlayerAccountService";
import { IPsyonixService } from "../Psyonix/PsyonixService";
import { TYPES } from "../types";

export interface ISalaryCheckService {
    getSplitAccounts(platform: Platform, num?: number): Promise<Array<Array<PlayerAccount>>>;

    ping(platform: Platform, array: Array<PlayerAccount>): Promise<void>;

    save(platform: Platform, response: PsyonixApiResponse): Promise<void>;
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
    async getSplitAccounts(platform: Platform, num: number = 100) {
        const accounts: Array<PlayerAccount> = await this.playerAccountService.getPlayerAccountsByPlatform(platform);
        const accountsArrays: Array<Array<PlayerAccount>> = [];
        while (accounts.length > 0) {
            let splice = accounts.splice(0, num);
            accountsArrays.push(splice);
        }
        return accountsArrays;
    }

    /**
     * The array needs to be 100 or less in length.
     * @param platform 
     * @param array 
     */
    async ping(platform: Platform, array: Array<PlayerAccount>) {
        const psyonixApiResponse = await this.psyonixService.getResponseByPlayerAccounts(platform, array);

        // there is probably some logic that belongs here to verify the response
        // for example, getting a 400 code back means a single tracker is broken
        // we need to split the array in half and resend to requests in that case
        // this logic might belong in the PsyonixService itself though, I am unsure

        this.save(platform, psyonixApiResponse);
    }

    async save(platform: Platform, response: PsyonixApiResponse) {

        // save the responses somewhere
        // I have no idea where this information belongs

        console.log("You saved a salary check!");
    }
}