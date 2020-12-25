import { inject, injectable } from "inversify";
import * as fetch from "node-fetch";
import { Platform } from "../../models/Enums/Platform";
import { IPlayerService } from "../Player/PlayerService"
import { TYPES } from "../types";
import { PsyonixApiResponse } from "../../models/PsyonixApiResponse/PsyonixApiResponse.type";
import { PlayerAccount } from "../../models/PlayerAccount/PlayerAccount.type";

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

            case Platform.EPIC: // fall-through
            case Platform.UNKNOWN: // fall-through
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
        const response = await fetch.default(`https://api.rocketleague.com/api/v1/${platformCode}/playerskills/`, {
            method: "post",
            headers: [
                ["content-type", "application/json"],
                ["Authorization", process.env["psyonix_token"] || ""]
            ],
            body: JSON.stringify({ "player_ids": trackerIds })
        });

        return new PsyonixApiResponse(platform, response);
    }

    /**
     * Creates an array with one PsyonixApiResponse per platform on which an MLEID has an account.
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