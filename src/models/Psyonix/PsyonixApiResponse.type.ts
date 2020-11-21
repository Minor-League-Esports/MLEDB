import * as fetch from "node-fetch";
import { Platform } from "../Enums/Platform";

export class PsyonixApiResponse {
    constructor(platform: Platform, response: fetch.Response) {
        this.platform = platform;
        this.rawResponse = response;
    }

    init = async () => {
        const json = await this.rawResponse.json();
        console.log(JSON.stringify(json, null, 2));
        this.userId = json[0]["user_id"];
        this.userName = json[0]["user_name"];
        return Promise.resolve();
    }

    platform: Platform;
    rawResponse: fetch.Response;
    userId: string;
    userName: string;
    playlist: string;
    tier: string;
    division: string;
    skill: string;
    matchesPlayed: string;
    winStreak: string;
    sigma: string;
    mu: string;
}