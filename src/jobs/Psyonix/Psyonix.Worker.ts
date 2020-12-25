import { Job, Worker } from "bullmq";
import { inject, injectable } from "inversify";
import { getRedis } from "../../factories/IORedisFactory";
import { Platform } from "../../models/db/Enums/Platform";
import { PlayerAccount } from "../../models/db/PlayerAccount/PlayerAccount.type";
import { PsyonixApiResponse } from "../../models/internal/PsyonixApiResponse/PsyonixApiResponse.type";
import { IPlayerAccountService } from "../../services/Player/PlayerAccountService";
import { IPsyonixService } from "../../services/Psyonix/PsyonixService";
import { TYPES } from "../../services/types";

export interface ISalaries {
    ping(platform: Platform, arr: Array<PlayerAccount>): Promise<void>;

    logAndMoveOn(platform: Platform, response: PsyonixApiResponse, array: Array<PlayerAccount>): Promise<void>;

    save(platform: Platform, response: PsyonixApiResponse): Promise<void>;

    run(job: Job): Promise<void>;
}

@injectable()
export class Salaries implements ISalaries {
    @inject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService;
    @inject(TYPES.PsyonixService) psyonixService: IPsyonixService;

    async ping(platform: Platform, accounts: Array<PlayerAccount>) {
        const response = await this.psyonixService.getResponseByPlayerAccounts(platform, accounts);
        switch (response.rawResponse.status) {
            // statusMessage: OK
            // successful post
            case 200: {
                this.save(platform, response);
                break;
            }

            // statusMessage: Bad Request
            // the array contains a broken tracker
            case 400: {
                if (accounts.length > 1) {
                    // split the array in half and try again
                    // recursively ends up here eventually with a single tracker
                    const newArr = accounts.splice(0, Math.floor(accounts.length / 2));
                    this.ping(platform, accounts);
                    this.ping(platform, newArr);
                }
                else {
                    // this tracker is broken
                    // log it and move on
                    this.logAndMoveOn(platform, response, accounts);
                }
                break;
            }

            // statusMessage: ERROR
            // some other client error happened
            case 403: {
                // something is wrong with the array of trackers
                // log it and move on
                this.logAndMoveOn(platform, response, accounts);
                break;
            }

            // something unexpected happened
            default: {
                // something went wrong and it probably isn't our fault but who knows
                // log it and move on
                this.logAndMoveOn(platform, response, accounts);
                break;
            }
        }

    }

    async logAndMoveOn(platform: Platform, response: PsyonixApiResponse, array: Array<PlayerAccount>) {

        // log the broken response somewhere

    }

    async save(platform: Platform, response: PsyonixApiResponse) {

        // save the responses somewhere

    }

    /**
     * For each platform, get all accounts, then split those accounts into an Array<Array<string>>. 
     * Each inner array is <=100. Then send each inner array <=100 to Psyonix
     */
    async run() {
        console.log("Running salaries...");
        for (let platform of [Platform.STEAM, Platform.PS4, Platform.XBOX]) {
            const accounts = await this.playerAccountService.getPlayerAccountsByPlatform(platform);
            const accountsArrays = [];
            while (accounts.length > 0) {
                let splice = accounts.splice(0, 100);
                accountsArrays.push(splice);
            }
            for (let array of accountsArrays) {
                this.ping(platform, array);
            }
        }
    }
}

async function run(job: Job) {
    const s = new Salaries();
    s.run();
}

export const PsyonixWorker = new Worker("psyonix", run, { connection: getRedis() });

PsyonixWorker.on("waiting", async (job: Job) => {
    console.log("| " + Object.keys(job));
    console.log(`A job with ID ${job.id} is waiting`);
});