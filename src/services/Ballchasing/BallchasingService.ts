import {injectable} from "inversify";
import superagent, {Response} from "superagent";
import {BallchasingApiResponseFactory} from "../../models/internal/BallchasingApiResponse/BallchasingApiResponseFactory";
import {
    BallchasingApiPlayer,
    BallchasingApiResponse,
    BallchasingApiTeam
} from "../../models/internal/BallchasingApiResponse/BallchasingApiResponse";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {Map as _Map} from "../../models/db/enums/Map";
import {TeamCoreStats} from "../../models/db/TeamCoreStats/TeamCoreStats.type";
import {PlayerStatsCore} from "../../models/db/PlayerStatsCore/PlayerStatsCore.type";
import {PlayerStats} from "../../models/db/PlayerStats/PlayerStats.type";
import {Color} from "../../models/db/Enums/Color";

export interface IBallchasingService {
    ping(): Promise<Response>;
    uploadReplay(file: Buffer, filename?: string): Promise<BallchasingUploadResponse>;
    getReplayStats(replayId: string): Promise<BallchasingApiResponse>;
    mapReplayStats(rawStats: BallchasingApiResponse): Promise<SeriesReplay>;
}

export interface BallchasingUploadResponse {
    id: string,
    location: string,
    error?: string,
}

@injectable()
export class BallchasingService implements IBallchasingService {
    apiKey: string;

    private ballchasingMapLookup: Map<string, _Map> = new Map(
        [
            ["ballchasing_map_code", _Map.AQUADOME],
            ["ballchasing_map_code", _Map.BECKWITH_PARK],
            ["ballchasing_map_code", _Map.BECKWITH_PARK_MIDNIGHT],
            ["ballchasing_map_code", _Map.BECKWITH_PARK_STORMY], //TODO: This shit. They're Map Codes.

        ]);



    constructor() {
        const key = process.env["ballchasingApiKey"];
        if(!key) {
            throw new Error("Could not initialize Ballchasing Service: Missing API Key!");
        }
        this.apiKey = key;
    }

    async ping(): Promise<Response> {
        return superagent.get("https://ballchasing.com/api")
            .set({
                Authorization: this.apiKey
            });
    }

    async uploadReplay(file: Buffer, filename = "mle.replay"): Promise<BallchasingUploadResponse> {
        const response = await superagent
            .post("https://ballchasing.com/api/v2/upload")
            .attach("file", file, {contentType:"binary/octet-stream", filename})
            .type("multipart/form-data")
            .set("Authorization", this.apiKey)
            .ok(res => res.status === 409 || res.status === 201);

        if(response.body.hasOwnProperty("id") && response.body.hasOwnProperty("location"))
            return response.body as BallchasingUploadResponse;
        else
            throw new Error("Malformed response from ballchasing API service");
    }

    async getReplayStats(replayId: string, depth = 0): Promise<BallchasingApiResponse> {
        if(depth > 3) {
            throw new Error("Replay took too long to process");
        }
        console.log(replayId);
        const response = await superagent
            .get(`https://ballchasing.com/api/replays/${replayId}`)
            .set("Authorization", this.apiKey);
        if(response.body.hasOwnProperty("status") && response.body.status === "pending") {
            // Retry in 10 seconds
            const sleep = (ms:number) => new Promise(r => setTimeout(r, ms));
            await sleep(10000);
            console.log("Retrying...");
            return this.getReplayStats(replayId, depth + 1);
        } else {
            return BallchasingApiResponseFactory(response.body);
        }
    }




    mapReplayStats(rawStats: BallchasingApiResponse): Promise<SeriesReplay> {
        const seriesReplay = new SeriesReplay();
        seriesReplay.map = this.ballchasingMapLookup.get(rawStats.map_code)?? _Map.UNKNOWN;
        seriesReplay.matchGuid = rawStats.rocket_league_id;
        seriesReplay.ballchasingId = rawStats.id;
        seriesReplay.duration = rawStats.duration;
        seriesReplay.overtime = rawStats.overtime;
        seriesReplay.overtimeSeconds = rawStats.overtime_seconds?? 0;
        //TODO: Winning Team
        //TODO: Winning Color
        seriesReplay.played = rawStats.date;

        function ParseTeam(rawData:BallchasingApiTeam, color: Color): void{
            const aTeamCoreStats = new TeamCoreStats(); //TODO: Same thing as we did to Series Replay
            aTeamCoreStats.color = color;
            aTeamCoreStats.goals = rawData.stats.core.goals;
            //need to go a level deeper to get to some of the core stats, figure it out dumbass.


            seriesReplay.teamStats.add(aTeamCoreStats);
        }
        ParseTeam(rawStats.blue,Color.BLUE);
        ParseTeam(rawStats.orange,Color.ORANGE);


        function ParsePlayer(rawData : BallchasingApiPlayer, color : Color): void {
            const playerCoreStats = new PlayerStatsCore();//TODO: Same thing as we did to Series Replay
            const playerStatistics = new PlayerStats();//TODO: Same thing as we did to Series Replay
            //Rawdata.stats.whatever to get to player core stats.
            //rawdata.stats.whatever to get to playerextrastats
            playerCoreStats.color = color;


            seriesReplay.playerCoreStats.add(playerCoreStats);
            seriesReplay.playerExtraStats.add(playerStatistics);

        }
        rawStats.blue.players.forEach( p => ParsePlayer(p,Color.BLUE));
        rawStats.orange.players.forEach(p => ParsePlayer(p,Color.ORANGE));




        return Promise.resolve(seriesReplay);
    }
}