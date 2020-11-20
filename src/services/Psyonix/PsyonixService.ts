import { inject, injectable } from "inversify";
import * as fetch from "node-fetch";
import { Platform } from "../../models/Enums/Platform";
import { IPlayerAccountService } from "../Player/PlayerAccountService";
import { IPlayerService } from "../Player/PlayerService"
import { TYPES } from "../types";

export interface IPsyonixService {
    getPlatformCode(platform: string): Promise<string>;
    post(platform: string, trackerIds: Array<string>): Promise<fetch.Response>;
    postPlayerAccountsByMleid(mleid: number): Promise<Array<fetch.Response>>;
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
            default:
                return "";
        }
    }

    async post(platform: string, trackerIds: Array<string>): Promise<fetch.Response> {
        const response = await fetch.default(`https://api.rocketleague.com/api/v1/${platform}/playerskills/`, {
            method: "post",
            headers: [
                ["content-type", "application/json"],
                ["Authorization", process.env["psyonix_token"] || ""]
            ],
            body: JSON.stringify({ "player_ids": trackerIds })
        });

        return response;
    }

    async postPlayerAccountsByMleid(mleid: number): Promise<Array<fetch.Response>> {
        const responses = [];
        const player = await this.playerService.getPlayerByMLEID(mleid);

        await player.accounts.loadItems();

        for (let playerAccount of player.accounts) {
            const trackerId = playerAccount.tracker.split("/")[playerAccount.tracker.split("/").length - 1];
            const platform = await this.getPlatformCode(playerAccount.platform);
            const response = await this.post(platform, [trackerId]);
            responses.push(response);
        }

        return responses;
    }
}