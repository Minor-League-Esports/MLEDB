import { inject, injectable } from "inversify";
import { Platform } from "../../models/db/Enums/Platform";
import { IPlayerService } from "../Player/PlayerService";
import { TYPES } from "../types";
import { PsyonixApiResponse, PsyonixApiResponseFactory, PsyonixApiUserFactory } from "../../models/internal/PsyonixApiResponse/PsyonixApiResponse.type";
import { PlayerAccount } from "../../models/db/PlayerAccount/PlayerAccount.type";
import superagent from "superagent";
import * as config from "config";

export interface IPsyonixService {
    getPlatformCode(platform: Platform): Promise<string>;

    getPlatformIds(accounts: Array<PlayerAccount>): Promise<Array<string>>;

    getResponseByPlayerAccounts(platform: Platform, accounts: Array<PlayerAccount>): Promise<PsyonixApiResponse>;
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

            case Platform.EPIC:
                return "epic";

            default:
                return "";
        }
    }

    /**
     * Get an array of platformIds from an array of PlayerAccounts
     * @param accounts
     * @param forPsyonix
     */
    async getPlatformIds(accounts: Array<PlayerAccount>, forPsyonix = false): Promise<string[]> {
        return accounts.map(account => {
            if(account.platform === Platform.EPIC && forPsyonix) {
                return account.tracker.split("/")[6];
            }
            return account.platformId;
        });
    }

    /**
     * Get a single PsyonixApiResponse for up to 100 PlayerAccounts that share a platform.
     * Providing more than 100 responses will cause the Psyonix API to return an error instead of data.
     * The Psyonix API also returns an error if any 1 account provided does not work.
     */
    async getResponseByPlayerAccounts(platform: Platform, accounts: Array<PlayerAccount>): Promise<PsyonixApiResponse> {
        const platformCode = await this.getPlatformCode(platform);
        const platformIds = await this.getPlatformIds(accounts, true);
        const response = await superagent.post(`https://api.rocketleague.com/api/v1/${platformCode}/playerskills/`)
            // by default, superagent throws an error on any failed request
            // superagent also treats all 4xx and 5xx codes as failures
            // we want to handle 400 codes ourself, 
            // so with ok(), we are specifying exactly which codes are "successes" for us
            // if the status is not ok, then this function is never exited because
            // superagent threw an error
            .ok(res => res.status === 200 || res.status === 400)
            .set("content-type", "application/json")
            .set("Authorization", config.get("psyonix.key") ?? "")
            .send({ player_ids: platformIds });

        // PsyonixApiResponseFactory expects an array for the body, 
        // but the PsyApi returns an object on 400 codes
        // So we're checking to ensure it's a 200 before sending it, 
        // and sending an empty array otherwise.
        const users = response.status === 200
            ? response.body.map(PsyonixApiUserFactory)
            : [];
        return PsyonixApiResponseFactory(platform, response.status, users);
    }
}