import {injectable} from "inversify";
import superagent, {Response} from "superagent";

export interface IBallchasingService {
    ping(): Promise<Response>;

    uploadReplay(file: Buffer, filename?: string): Promise<BallchasingUploadResponse>;

    getReplayStats(replayId: string): Promise<Response>;
}

export interface BallchasingUploadResponse {
    id: string,
    location: string,
    error?: string,
}

@injectable()
export class BallchasingService implements IBallchasingService {
    apiKey: string;
    lastRequest: number;

    constructor() {
        const key = process.env["ballchasingApiKey"];
        if (!key) {
            throw new Error("Could not initialize Ballchasing Service: Missing API Key!");
        }
        this.apiKey = key;
    }

    async ping(): Promise<Response> {
        if (process.env.NODE_ENV !== "production" && this.lastRequest > (new Date().getTime() + 500)) {
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        let response: Response | undefined = undefined;
        try {
            response = await superagent.get("https://ballchasing.com/api")
                .set({
                    Authorization: this.apiKey
                });
        } catch (e) {
            this.lastRequest = new Date().getTime();
            throw e;
        }
        if (!response) {
            throw new Error("Response missing!");
        }
        return response;
    }


    async uploadReplay(file: Buffer, filename = "mle.replay"): Promise<BallchasingUploadResponse> {
        if (process.env.NODE_ENV !== "production" && this.lastRequest > (new Date().getTime() + 500)) {
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        let response: Response | undefined = undefined;
        try {
            response = await superagent
                .post("https://ballchasing.com/api/v2/upload")
                .attach("file", file, {contentType: "binary/octet-stream", filename})
                .type("multipart/form-data")
                .set("Authorization", this.apiKey)
                .ok(res => res.status === 409 || res.status === 201);
        } catch (e) {
            this.lastRequest = new Date().getTime();
            throw e;
        }
        this.lastRequest = new Date().getTime();
        if (!response) {
            throw new Error("Response missing!");
        }

        if (process.env.NODE_ENV !== "production" && response.body.hasOwnProperty("id") && response.body.hasOwnProperty("location"))
            return response.body as BallchasingUploadResponse;
        else
            throw new Error("Malformed response from ballchasing API service");

    }

    async getReplayStats(replayId: string, depth = 0): Promise<Response> {
        if (process.env.NODE_ENV !== "production" && this.lastRequest > (new Date().getTime() + 500)) {
            await new Promise(resolve => setTimeout(resolve, 500));
        }
        if (depth > 3) {
            throw new Error("Replay took too long to process");
        }
        console.log(replayId);
        let response: Response | undefined = undefined;
        try {
            response = await superagent
                .get(`https://ballchasing.com/api/replays/${replayId}`)
                .set("Authorization", this.apiKey);
        } catch (e) {
            this.lastRequest = new Date().getTime();
            throw e;
        }
        if (!response) {
            throw new Error("Response missing!");
        }

        if (response.body.hasOwnProperty("status") && response.body.status === "pending") {
            // Retry in 10 seconds
            const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
            await sleep(10000);
            console.log("Retrying...");
            return this.getReplayStats(replayId, depth + 1);
        } else {
            return response.body;
        }

    }
}