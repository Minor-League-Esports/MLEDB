import {injectable} from "inversify";
import superagent from "superagent";
import FormData from "form-data";

export interface IBallchasingService {
    ping(): Promise<any>
    uploadReplay(file: Buffer, filename?: string): Promise<BallchasingUploadResponse>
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
        console.log("BUFFER", file);
        const response = await superagent
            .post("https://ballchasing.com/api/v2/upload")
            .attach("file", file, {contentType:"binary/octet-stream", filename:"mle.replay"})
            .type("multipart/form-data")
            .set("Authorization", this.apiKey)
            .ok(res => res.status === 409 || res.status === 201)


        console.log("RESPONSE", response.body)
        if(response.body.hasOwnProperty("id") && response.body.hasOwnProperty("location"))
            return response.body as BallchasingUploadResponse;
        else
            throw new Error("Malformed response from ballchasing API service")
    }
}