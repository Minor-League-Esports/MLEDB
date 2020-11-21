import { inject, injectable } from "inversify";
import * as fetch from "node-fetch";
import { Platform } from "../../models/Enums/Platform";
import { IPlayerAccountService } from "../Player/PlayerAccountService";
import { IPlayerService } from "../Player/PlayerService"
import { TYPES } from "../types";
import { PsyonixApiResponse } from "../../models/Psyonix/PsyonixApiResponse.type"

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

    async getResponseByMleid(mleid: number): Promise<Array<PsyonixApiResponse>> {
        const responses = [];
        const player = await this.playerService.getPlayerByMLEID(mleid);
        await player.accounts.loadItems();

        for (let playerAccount of player.accounts) {
            const trackerId = playerAccount.tracker.split("/")[playerAccount.tracker.split("/").length - 1];
            const response = await this.getResponseByTrackerIds(playerAccount.platform, [trackerId]);
            responses.push(response);
        }

        return responses;
    }
}