import {injectable} from "inversify";
import superagent from "superagent";
import FormData from "form-data";
import * as util from "util";

export interface IBallchasingService {
    ping(): Promise<any>;
    uploadReplay(file: Buffer, filename?: string): Promise<BallchasingUploadResponse>;
    getReplayStats(replayId: string): Promise<any>;
}

export interface BallchasingUploadResponse {
    id: string,
    location: string,
    error?: string,
}

@injectable()
export class BallchasingService implements IBallchasingService {
    apiKey: string;

    constructor() {
        const key = process.env["ballchasingApiKey"];
        if(!key) {
            throw new Error("Could not initialize Ballchasing Service: Missing API Key!")
        }
        this.apiKey = key;
    }

    async ping(): Promise<any> {
        return superagent.get("https://ballchasing.com/api")
            .set({
                Authorization: this.apiKey
            })
    }

    async uploadReplay(file: Buffer, filename: string = "mle.replay"): Promise<BallchasingUploadResponse> {
        const response = await superagent
            .post("https://ballchasing.com/api/v2/upload")
            .attach("file", file, {contentType:"binary/octet-stream", filename:"mle.replay"})
            .type("multipart/form-data")
            .set("Authorization", this.apiKey)
            .ok(res => res.status === 409 || res.status === 201)

        if(response.body.hasOwnProperty("id") && response.body.hasOwnProperty("location"))
            return response.body as BallchasingUploadResponse;
        else
            throw new Error("Malformed response from ballchasing API service")
    }

    async getReplayStats(replayId: string, depth: number = 0): Promise<any> {
        if(depth > 3) {
            throw new Error("Replay took too long to process")
        }
        console.log(replayId);
        const response = await superagent
            .get(`https://ballchasing.com/api/replays/${replayId}`)
            .set("Authorization", this.apiKey)
        if(response.body.hasOwnProperty("status") && response.body.status === "pending") {
            // Retry in 10 seconds
            const sleep = (ms:number) => new Promise(r => setTimeout(r, ms))
            await sleep(10000)
            console.log("Retrying...")
            return this.getReplayStats(replayId, depth + 1)
        } else {
            return response.body;
        }

    }
}