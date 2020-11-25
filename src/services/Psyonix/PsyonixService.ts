import { inject, injectable } from "inversify";
import * as fetch from "node-fetch";
import { Platform } from "../../models/Enums/Platform";
import { IPlayerAccountService } from "../Player/PlayerAccountService";
import { IPlayerService } from "../Player/PlayerService"
import { TYPES } from "../types";
import { PsyonixApiResponse } from "../../models/PsyonixApiResponse/PsyonixApiResponse.type"

export interface IPsyonixService {
    getPlatformCode(platform: string): Promise<string>;
    getResponseByTrackerIds(platform: string, trackerIds: Array<string>): Promise<PsyonixApiResponse>;
    getResponseByMleid(mleid: number): Promise<Array<PsyonixApiResponse>>;
}

@injectable()
export class PsyonixService implements IPsyonixService {
    @inject(TYPES.PlayerService) playerService: IPlayerService;
    @inject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService;

    async getPlatformCode(platform: Platform): Promise<string> {
        switch (platform) {
            case Platform.STEAM:
                return "steam";

            case Platform.PS4:
                return "ps4";

            case Platform.XBOX:
                return "xboxone";

            case Platform.EPIC: // fall-through
            case Platform.UNKNOWN:
            default:
                return "";
        }
    }

    /**
     * Get a single PsyonixApiResponse for up to 100 tracker IDs on a single platform.
     * Providing more than 100 responses will cause the Psyonix API to return an error instead of data.
     */
    async getResponseByTrackerIds(platform: Platform, trackerIds: Array<string>): Promise<PsyonixApiResponse> {
        const platformCode = await this.getPlatformCode(platform);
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
     * Populates an array with a PsyonixApiResponse per platform on which an MLEID has an account, then returns that array.
     */
    async getResponseByMleid(mleid: number): Promise<Array<PsyonixApiResponse>> {
        const responses = [];
        const player = await this.playerService.getPlayerByMLEID(mleid);
        await player.accounts.loadItems();

        const steamIds = [];
        const xboxIds = [];
        const ps4Ids = [];
        for (let account of player.accounts) {
            // Should this line be broken out into its own function somewhere else? 
            // I imagine there will be other circumstances  where we want just the account ID from the link
            const trackerId = account.tracker.split("/")[account.tracker.split("/").length - 1];

            switch (account.platform) {
                case Platform.STEAM:
                    steamIds.push(trackerId);
                    break;

                case Platform.XBOX:
                    xboxIds.push(trackerId);
                    break;

                case Platform.PS4:
                    ps4Ids.push(trackerId);
                    break;

                default:
                    break;
            }
        }

        if (steamIds.length) {
            const response = await this.getResponseByTrackerIds(Platform.STEAM, steamIds);
            responses.push(response);
        }
        if (xboxIds.length) {
            const response = await this.getResponseByTrackerIds(Platform.XBOX, xboxIds);
            responses.push(response);
        }
        if (ps4Ids.length) {
            const response = await this.getResponseByTrackerIds(Platform.PS4, ps4Ids);
            responses.push(response);
        }

        return responses;
    }
}