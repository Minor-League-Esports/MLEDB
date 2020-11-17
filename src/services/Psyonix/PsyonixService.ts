import { injectable } from "inversify";
import * as fetch from "node-fetch";

export interface IPsyonixService {
    post(platform: string, trackerIds: Array<string>): Promise<fetch.Response>;
}

@injectable()
export class PsyonixService implements IPsyonixService {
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
}