import { inject, injectable } from "inversify";
import { Platform } from "../../models/db/Enums/Platform";
import { IPlayerService } from "../Player/PlayerService"
import { TYPES } from "../types";
import { PsyonixApiResponse, PsyonixApiResponseFactory } from "../../models/internal/PsyonixApiResponse/PsyonixApiResponse.type";
import { PlayerAccount } from "../../models/db/PlayerAccount/PlayerAccount.type";
import superagent from "superagent";

export interface IPsyonixService {
    getPlatformCode(platform: Platform): Promise<string>;

    getTrackerIdsFromPlayerAccounts(accounts: Array<PlayerAccount>): Promise<Array<string>>;

    getResponseByPlayerAccounts(platform: Platform, accounts: Array<PlayerAccount>): Promise<PsyonixApiResponse>;

    getResponseByMleid(mleid: number): Promise<Array<PsyonixApiResponse>>;
}

@injectable()
export class PsyonixService implements IPsyonixService {
    @inject(TYPES.PlayerService) playerService: IPlayerService;

    /**
     * Get a Platform string formatted for Psyonix.
     * @param platform 
     */
    async getPlatformCode(platform: Platform): Promise<string> {
        switch (platform) {
            case Platform.STEAM:
                return "steam";

            case Platform.PS4:
                return "ps4";

            case Platform.XBOX:
                return "xboxone";

            default:
                return "";
        }
    }

    /**
     * Get an array of trackerIds formatted for Psyonix, from PlayerAccounts.
     * @param accounts 
     */
    async getTrackerIdsFromPlayerAccounts(accounts: Array<PlayerAccount>) {
        const trackerIdArrs = accounts.map((e) => {
            const parsedUrl = new URL(e.tracker);
            return parsedUrl.pathname.split("/")[4];
        });
        return trackerIdArrs;
    }

    /**
     * Get a single PsyonixApiResponse for up to 100 PlayerAccounts that share a platform.
     * Providing more than 100 responses will cause the Psyonix API to return an error instead of data.
     * The Psyonix API also returns an error if any 1 account provided does not work.
     */
    async getResponseByPlayerAccounts(platform: Platform, accounts: Array<PlayerAccount>): Promise<PsyonixApiResponse> {
        const platformCode = await this.getPlatformCode(platform);
        const trackerIds = await this.getTrackerIdsFromPlayerAccounts(accounts);
        const response = await superagent.post(`https://api.rocketleague.com/api/v1/${platformCode}/playerskills/`)
            // by default, superagent throws an error on any failed request
            // superagent also treats all 4xx and 5xx codes as failures
            // we want to handle 400 codes ourself, 
            // so with ok(), we are specifying exactly which codes are "successes" for us
            // if the status is not ok, then this function is never exited because
            // superagent threw an error
            .ok(res => res.status === 200 || res.status === 400)
            .set("content-type", "application/json")
            .set("Authorization", process.env["psyonix_token"] ?? "")
            .send({ player_ids: trackerIds });

        return PsyonixApiResponseFactory(platform, response);
    }

    /**
     * Creates an array with one PsyonixApiResponse per platform on which an MLEID has an account.
     * 
     * TODO: if a single account on a platform fails at the API level, every account will fail.
     * This needs to handle that case, at least with console accounts, since their IDs are subject to change.
     * 
     * POSSIBLE FIX: the SalaryCheckService has a pingWithSplitOnFail function.
     * That function automatically saves the responses it gets.
     * Once saving is implemented, it could be called here instead of getResponseByPlayerAccounts.
     * It's also possible that this function belongs in SalaryCheckSerice instead of here.
     */
    async getResponseByMleid(mleid: number): Promise<Array<PsyonixApiResponse>> {
        const player = await this.playerService.getPlayerByMLEID(mleid);
        await player.accounts.loadItems();

        const steamAccounts = [];
        const xboxAccounts = [];
        const epicAccounts = [];
        const ps4Accounts = [];
        for (let account of player.accounts) {
            switch (account.platform) {
                case Platform.STEAM:
                    steamAccounts.push(account);
                    break;

                case Platform.XBOX:
                    xboxAccounts.push(account);
                    break;

                case Platform.PS4:
                    ps4Accounts.push(account);
                    break;

                case Platform.EPIC:
                    epicAccounts.push(account);
                    break;

                default:
                    break;
            }
        }

        let promises = [];
        if (steamAccounts.length) { promises.push(this.getResponseByPlayerAccounts(Platform.STEAM, steamAccounts)); }
        if (xboxAccounts.length) { promises.push(this.getResponseByPlayerAccounts(Platform.XBOX, xboxAccounts)); }
        if (epicAccounts.length) { promises.push(this.getResponseByPlayerAccounts(Platform.EPIC, epicAccounts)); }
        if (ps4Accounts.length) { promises.push(this.getResponseByPlayerAccounts(Platform.PS4, ps4Accounts)); }

        return await Promise.all(promises);
    }
}