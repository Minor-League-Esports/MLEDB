import {inject, injectable} from "inversify";
import superagent, {Response} from "superagent";
import {BallchasingApiResponseFactory} from "../../models/internal/BallchasingApiResponse/BallchasingApiResponseFactory";
import {
    BallchasingApiPlayer,
    BallchasingApiResponse,
    BallchasingApiTeam
} from "../../models/internal/BallchasingApiResponse/BallchasingApiResponse";
import {SeriesReplay} from "../../models/db/SeriesReplay/SeriesReplay.type";
import {Map as _Map} from "../../models/db/Enums/Map";
import {TeamCoreStats} from "../../models/db/TeamCoreStats/TeamCoreStats.type";
import {PlayerStatsCore} from "../../models/db/PlayerStatsCore/PlayerStatsCore.type";
import {PlayerStats} from "../../models/db/PlayerStats/PlayerStats.type";
import {Color} from "../../models/db/Enums/Color";
import {TYPES} from "../types";
import {IPlayerAccountService} from "../Player/PlayerAccountService";
import {Platform} from "../../models/db/Enums/Platform";
import {ITeamService} from "../Team/TeamService";
import {RateLimit} from "./RateLimit";
import {IDiscordLogService} from "../DiscordLog/DiscordLogService";
import { Match } from "../../models/db/Match/Match.type";
import { Fixture } from "../../models/db/Fixture/Fixture.type";
import { Series } from "../../models/db/Series/Series.type";
import { RootBallchasingGroup } from "../../models/db/Enums/RootBallchasingGroup";
import { IRootBallchasingGroupIdService } from "../RootBallchasingGroupId/RootBallchasingGroupIdService";
import { Root } from "type-graphql";
import { League } from "../../models/db/Enums/League";
import { IBrandingService } from "../Branding/BrandingService";
import moment from "moment";
import { ScrimType } from "../../models/db/Enums/ScrimType";

export interface IBallchasingService {
    // API functions

    /**
     * Pings the root endpoint of the ballchasing API, which will respond with 200 or 500 depending on the health of their systems.
     * Endpoint: https://ballchasing.com/api/
     * @returns The response that the ballchasing object gave us
     */
    ping(): Promise<Response>;

    /**
     * Uploads a replay file to ballchasing. When upload is successful, 201 is returned. Is the uploaded replay already exists, a 409 is returned. // TODO I think we're exempt from this because we have an org account?
     * Endpoint: https://ballchasing.com/api/v2/upload
     * @param file A buffer containing the replay file to upload.
     * @returns A BallChasingUploadResponse containing the ID and URL location of the uploaded replay.
     */
    uploadReplay(file: Buffer, type: RootBallchasingGroup): Promise<BallchasingUploadResponse>;

    /**
     * Gets stats for a replay from Ballchasing. If the replay is still pending upload, this function will retry by calling itself up to a maximum of 3 times.
     * Endpoint: https://ballchasing.com/api/replays/{id}
     * @param replayId The ID of the replay to fetch stats for.
     * @returns a BallchasingApiResponse containing information/statistics about the replay.
     */
    getReplayStats(replayId: string): Promise<BallchasingApiResponse>;

    createSeriesGroup(series: Series): Promise<string>;

    regroupReplay(replay: SeriesReplay): Promise<void>;
    
    ////////////////////////////////////////////////////////////////////////////////////////////////////////

    mapReplayStats(rawStats: BallchasingApiResponse, isLeagueMatch?: boolean): Promise<SeriesReplay>;
}

const rateLimitDuration = process.env.NODE_ENV === "production" ? 100 : 500;

@injectable()
export class BallchasingService implements IBallchasingService {
    @inject(TYPES.PlayerAccountService) playerAccountService: IPlayerAccountService;
    @inject(TYPES.TeamService) teamService: ITeamService;
    @inject(TYPES.DiscordLogService) dls: IDiscordLogService;
    @inject(TYPES.BrandingService) brandingService: IBrandingService;
    @inject(TYPES.RootBallchasingGroupIdService) rbcgids: IRootBallchasingGroupIdService;

    apiKey: string;
    lastRequest: number;

    private ballchasingMapLookup: Map<string, _Map> = new Map(
        [
            ["underwater_p", _Map.AQUADOME],
            ["park_p", _Map.BECKWITH_PARK],
            ["park_night_p", _Map.BECKWITH_PARK_MIDNIGHT],
            ["park_rainy_p", _Map.BECKWITH_PARK_STORMY],
            ["cs_p", _Map.CHAMPIONS_FIELD],
            ["cs_day_p", _Map.CHAMPIONS_FIELD_DAY],
            ["stadium_p", _Map.DFH_STADIUM],
            ["stadium_day_p", _Map.DFH_STADIUM_DAY],
            ["stadium_winter_p", _Map.DFH_STADIUM_SNOWY],
            ["stadium_foggy_p", _Map.DFH_STADIUM_STORMY],
            ["farm_p", _Map.FARMSTEAD],
            ["farm_night_p", _Map.FARMSTEAD_NIGHT],
            ["eurostadium_p", _Map.MANNFIELD],
            ["eurostadium_night_p", _Map.MANNFIELD_NIGHT],
            ["eurostadium_snownight_p", _Map.MANNFIELD_SNOWY],
            ["eurostadium_rainy_p", _Map.MANNFIELD_STORMY],
            ["neotokyo_standard_p", _Map.NEO_TOKYO],
            ["beach_p", _Map.SALTY_SHORES],
            ["beach_night_p", _Map.SALTY_SHORES_NIGHT],
            ["arc_p", _Map.STARBASE_ARC],
            ["chn_stadium_p", _Map.FORBIDDEN_TEMPLE],
            ["trainstation_p", _Map.URBAN_CENTRAL],
            ["trainstation_dawn_p", _Map.URBAN_CENTRAL_DAWN],
            ["trainstation_night_p", _Map.URBAN_CENTRAL_NIGHT],
            ["utopiastadium_p", _Map.UTOPIA_COLISEUM],
            ["utopiastadium_dusk_p", _Map.UTOPIA_COLISEUM_DUSK],
            ["utopiastadium_snow_p", _Map.UTOPIA_COLISEUM_SNOWY],
            ["wasteland_s_p", _Map.WASTELAND],
            ["wasteland_night_s_p", _Map.WASTELAND_NIGHT],
            ["cs_hw_p", _Map.RIVALS_ARENA]
        ]);
    private platformLookup: Map<string, Platform> = new Map(
        [
            ["XBox", Platform.XBOX],
            ["PS4", Platform.PS4],
            ["steam", Platform.STEAM],
            ["epic", Platform.EPIC]
        ]
    )

    constructor() {
        const key = process.env["ballchasingApiKey"];
        if (!key) {
            throw new Error("Could not initialize Ballchasing Service: Missing API Key!");
        }
        this.apiKey = key;
    }

    @RateLimit(rateLimitDuration)
    async ping(): Promise<Response> {
        let response: Response | undefined = undefined;
        try {
            response = await superagent.get("https://ballchasing.com/api")
                .set({
                    Authorization: this.apiKey
                });
        } finally {
            this.lastRequest = new Date().getTime();
        }
        if (!response) {
            throw new Error("Response missing!");
        }
        return response;
    }

    @RateLimit(rateLimitDuration)
    async uploadReplay(file: Buffer, type: RootBallchasingGroup): Promise<BallchasingUploadResponse> {
        // Determine where (what group) to upload this replay to

        let groupId: string | null;
        switch (type) {
            case RootBallchasingGroup.META: {
                groupId = (await this.rbcgids.getRootBallchasingGroupId({group: RootBallchasingGroup.META}))[0].groupId;
                break;
            }
            case RootBallchasingGroup.SCRIM: {
                groupId = (await this.rbcgids.getRootBallchasingGroupId({group: RootBallchasingGroup.SCRIM}))[0].groupId;
                break;
            }
            case RootBallchasingGroup.LEAGUE: {
                groupId = (await this.rbcgids.getRootBallchasingGroupId({group: RootBallchasingGroup.LEAGUE}))[0].groupId;
                break;
            }
            default: groupId = null;
        }

        console.log(`group: ${groupId}`);

        const filename = "mle.replay"; // TODO something better for this?

        const response: Response | undefined = await superagent
            .post(`https://ballchasing.com/api/v2/upload${
                type === RootBallchasingGroup.META
                    ? '?visibility=private'
                    : '?visibility=public'
            }${
                groupId
                    ? `&group=${groupId}`
                    : ''
            }`)
            .attach("file", file, {contentType: "binary/octet-stream", filename})
            .type("multipart/form-data")
            .set("Authorization", this.apiKey)
            .ok(res => res.status === 409 || res.status === 201);

        console.log("========================");
        console.log("========================");
        console.log(response);
        console.log("========================");
        console.log("========================");

        if (!response) {
            throw new Error("Response missing!");
        }

        if (response.body.hasOwnProperty("id") && response.body.hasOwnProperty("location"))
            return response.body as BallchasingUploadResponse;
        else
            throw new Error("Malformed response from ballchasing API service");
    }

    @RateLimit(rateLimitDuration)
    async getReplayStats(replayId: string, depth = 0): Promise<BallchasingApiResponse> {
        if (depth > 3) {
            throw new Error("Replay took too long to process");
        }

        const response: Response | undefined = await superagent
            .get(`https://ballchasing.com/api/replays/${replayId}`)
            .set("Authorization", this.apiKey);
        if (!response) {
            throw new Error("Response missing!");
        }

        if (response.body.hasOwnProperty("status") && response.body.status === "pending") {
            // Retry in 10 seconds
            const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
            await sleep(10000);
            console.log("Retrying...");
            return await this.getReplayStats(replayId, depth + 1);
        } else {
            try {
                return BallchasingApiResponseFactory(response.body);
            } catch (e) {
                await this.dls.reportException(e, "Failed to Parse Replay File");
                throw new Error(e);
            }
        }
    }

    async createSeasonGroup(seasonNumber: number): Promise<string> {
        return "";
    }

    async createMatchGroup(match: Match): Promise<string> {
        return "";    
    }

    async createFixtureGroup(fixture: Fixture): Promise<string> {
        return "";
    }

    async createSeriesGroup(series: Series): Promise<string> {
        let parentId;
        let groupName;
        if (series.scrim) {

            parentId = (await this.rbcgids.getRootBallchasingGroupId({group: RootBallchasingGroup.SCRIM}))[0].groupId;

            const league = series.league === League.UNKNOWN ? 'Casual' : await `${this.brandingService.toProperCase(series.league)} League`;
            const mode = await this.brandingService.toProperCase(series.mode);
            const type = series.scrim.type === ScrimType.BEST_OF ? ', Best Of' : series.scrim.type === ScrimType.ROUND_ROBIN ? ', Round Robin' : '';
            groupName = `Scrim | ${league} ${mode}${type} | ${moment(Date.now()).tz("America/New_York").format("YYYY-MM-DD kk:mm:ss z")}`;

        } else if (series.fixture) {
            parentId = series.fixture.ballchasingGroupId;

            const properLeague = await this.brandingService.toProperCase(series.league);
            const properMode = await this.brandingService.toProperCase(series.mode);
            groupName = `${properLeague} League ${properMode}`;

        } else {
            throw new Error(`Could not create ballchasing group for series with id=${series.id} because it has no attached scrim or fixture`);
        }

        const response: Response | undefined = await superagent
            .post("https://ballchasing.com/api/groups")
            .send({
                name: groupName,
                parent: parentId,
                player_identification: "by-id",
                team_identification: "by-player-clusters"
            })
            .set("Authorization", this.apiKey);
        console.log(response);

        if (response.body.hasOwnProperty("id")) return response.body.id as string;
        else throw new Error(`Ballchasing group creation response didn't contain groupId`);
    }

    async regroupReplay(replay: SeriesReplay): Promise<void> {
        const response: Response | undefined = await superagent
            .patch(`https://ballchasing.com/api/replays/${replay.ballchasingId}`)
            .send({group: replay.series.ballchasingGroupId})
            .set("Authorization", this.apiKey);
    }




    mapReplayStats = async (rawStats: BallchasingApiResponse, isLeagueMatch = false): Promise<SeriesReplay> => {
        const seriesReplay = new SeriesReplay();
        seriesReplay.map = this.ballchasingMapLookup.get(rawStats.map_code) ?? _Map.UNKNOWN;
        seriesReplay.matchGuid = rawStats.match_guid;
        seriesReplay.ballchasingId = rawStats.id;
        seriesReplay.duration = rawStats.duration;
        seriesReplay.overtime = rawStats.overtime;
        seriesReplay.overtimeSeconds = rawStats.overtime_seconds ?? 0;

        seriesReplay.played = new Date(rawStats.date);

        const ParseTeam = async (rawData: BallchasingApiTeam, color: Color): Promise<TeamCoreStats> => {
            const aTeamCoreStats = new TeamCoreStats();
            aTeamCoreStats.color = color;
            aTeamCoreStats.team = await this.teamService.getTeamByName("FA");
            aTeamCoreStats.goals = rawData.stats.core.goals;
            aTeamCoreStats.goals_against = rawData.stats.core.goals_against;
            aTeamCoreStats.possession_time = rawData.stats.ball.possession_time;
            aTeamCoreStats.time_in_side = rawData.stats.ball.time_in_side;

            return aTeamCoreStats;
        };

        seriesReplay.teamStats.add(await ParseTeam(rawStats.blue, Color.BLUE));
        seriesReplay.teamStats.add(await ParseTeam(rawStats.orange, Color.ORANGE));

        const teams = seriesReplay.teamStats.getItems();

        seriesReplay.winningColor = teams[0].goals > teams[1].goals ? teams[0].color : teams[1].color;


        const ParsePlayer = async (rawData: BallchasingApiPlayer, color: Color): Promise<[PlayerStatsCore, PlayerStats]> => {
            const playerCoreStats = new PlayerStatsCore();
            const playerStatistics = new PlayerStats();
            //player core stats.
            playerCoreStats.color = color;
            try {
                let platform_id: string;
                if (rawData.id.platform === "steam" || rawData.id.platform === "epic") {
                    platform_id = rawData.id.id;
                } else {
                    platform_id = rawData.name ?? "";
                }
                const playerAccount = await this.playerAccountService.getPlayerAccountByPlatformId(
                    platform_id
                );
                playerCoreStats.player = playerAccount.player;
                playerStatistics.player = playerAccount.player;
            } catch (e) {
                console.error(e);
                throw new Error(`This player does not exist in our database
                
                ${JSON.stringify(rawData.id, null, 2)}

                ${JSON.stringify(rawData, null, 2)}
                `);
            }
            playerCoreStats.score = rawData.stats.core.score;
            playerCoreStats.shots = rawData.stats.core.shots;
            playerCoreStats.goals = rawData.stats.core.goals;
            playerCoreStats.saves = rawData.stats.core.saves;
            playerCoreStats.assists = rawData.stats.core.assists;
            playerCoreStats.mvp = rawData.stats.core.mvp ?? false;
            playerCoreStats.mvpr = playerCoreStats.goals
                + (playerCoreStats.assists * 0.75)
                + (playerCoreStats.saves * 0.60)
                + (playerCoreStats.shots / 3);

            //playerextrastats
            playerStatistics.startTime = rawData.start_time;
            playerStatistics.endTime = rawData.end_time;

            playerStatistics.carName = rawData.car_name ?? "NA";
            playerStatistics.carId = rawData.car_id;
            playerStatistics.steeringSensitivity = rawData.steering_sensitivity;
            playerStatistics.playerPlatform = this.platformLookup.get(rawData.id.platform) ?? Platform.UNKNOWN;
            playerStatistics.cameraFov = rawData.camera.fov;
            playerStatistics.cameraHeight = rawData.camera.height;
            playerStatistics.cameraPitch = rawData.camera.pitch;
            playerStatistics.cameraDistance = rawData.camera.distance;
            playerStatistics.cameraStiffness = rawData.camera.stiffness;
            playerStatistics.cameraSwivelSpeed = rawData.camera.swivel_speed;
            playerStatistics.cameraTransitionSpeed = rawData.camera.transition_speed;
            playerStatistics.coreStats = playerCoreStats;
            //boost stats
            playerStatistics.boostPerMinute = rawData.stats.boost.bpm;
            playerStatistics.boostCollectedPerMinute = rawData.stats.boost.bcpm;
            playerStatistics.boostAverage = rawData.stats.boost.avg_amount;
            playerStatistics.boostCollected = rawData.stats.boost.amount_collected;
            playerStatistics.boostStolen = rawData.stats.boost.amount_stolen;
            playerStatistics.boostCollectedBig = rawData.stats.boost.amount_collected_big;
            playerStatistics.boostStolenBig = rawData.stats.boost.amount_stolen_big;
            playerStatistics.boostCollectedSmall = rawData.stats.boost.amount_collected_small;
            playerStatistics.boostStolenSmall = rawData.stats.boost.amount_stolen_small;
            playerStatistics.boostCountCollectedBig = rawData.stats.boost.count_collected_big;
            playerStatistics.boostCountStolenBig = rawData.stats.boost.count_stolen_big;
            playerStatistics.boostCountCollectedSmall = rawData.stats.boost.count_collected_small;
            playerStatistics.boostCountStolenSmall = rawData.stats.boost.count_stolen_small;
            playerStatistics.boostOverfill = rawData.stats.boost.amount_overfill;
            playerStatistics.boostOverfillStolen = rawData.stats.boost.amount_overfill_stolen;
            playerStatistics.boostWasted = rawData.stats.boost.amount_used_while_supersonic;
            playerStatistics.boostTimeEmpty = rawData.stats.boost.time_zero_boost;
            playerStatistics.boostPercentEmpty = rawData.stats.boost.percent_zero_boost;
            playerStatistics.boostTimeFull = rawData.stats.boost.time_full_boost;
            playerStatistics.boostPercentFull = rawData.stats.boost.percent_full_boost;
            playerStatistics.boostTime0To25 = rawData.stats.boost.time_boost_0_25;
            playerStatistics.boostTime25To50 = rawData.stats.boost.time_boost_25_50;
            playerStatistics.boostTime50To75 = rawData.stats.boost.time_boost_50_75;
            playerStatistics.boostTime75To100 = rawData.stats.boost.time_boost_75_100;
            playerStatistics.boostPercent0To25 = rawData.stats.boost.percent_boost_0_25;
            playerStatistics.boostPercent25To50 = rawData.stats.boost.percent_boost_25_50;
            playerStatistics.boostPercent50To75 = rawData.stats.boost.percent_boost_50_75;
            playerStatistics.boostPercent75To100 = rawData.stats.boost.percent_boost_75_100;
            //positioning stats
            playerStatistics.avgDistanceToBall = rawData.stats.positioning.avg_distance_to_ball;
            playerStatistics.avgDistanceToBallPossession = rawData.stats.positioning.avg_distance_to_ball_possession;
            playerStatistics.avgDistanceToBallNoPossession = rawData.stats.positioning.avg_distance_to_ball_no_possession;
            playerStatistics.avgDistanceToMates = rawData.stats.positioning.avg_distance_to_mates ?? 0;
            playerStatistics.timeDefensiveThird = rawData.stats.positioning.time_defensive_third;
            playerStatistics.timeNeutralThird = rawData.stats.positioning.time_neutral_third;
            playerStatistics.timeOffensiveThird = rawData.stats.positioning.time_offensive_third;
            playerStatistics.timeDefensiveHalf = rawData.stats.positioning.time_defensive_half;
            playerStatistics.timeOffensiveHalf = rawData.stats.positioning.time_offensive_half;
            playerStatistics.timeBehindBall = rawData.stats.positioning.time_behind_ball;
            playerStatistics.timeInfrontBall = rawData.stats.positioning.time_infront_ball;
            playerStatistics.timeMostBack = rawData.stats.positioning.time_most_back;
            playerStatistics.timeMostForward = rawData.stats.positioning.time_most_forward;
            playerStatistics.goalsAgainstWhileLastDefender = rawData.stats.positioning.goals_against_while_last_defender ?? 0;
            playerStatistics.timeClosestToBall = rawData.stats.positioning.time_closest_to_ball;
            playerStatistics.timeFarthestFromBall = rawData.stats.positioning.time_farthest_from_ball;
            playerStatistics.percentDefensiveThird = rawData.stats.positioning.percent_defensive_third;
            playerStatistics.percentOffensiveThird = rawData.stats.positioning.percent_offensive_third;
            playerStatistics.percentNeutralThird = rawData.stats.positioning.percent_neutral_third;
            playerStatistics.percentDefensiveHalf = rawData.stats.positioning.percent_defensive_half;
            playerStatistics.percentOffensiveHalf = rawData.stats.positioning.percent_offensive_half;
            playerStatistics.percentBehindBall = rawData.stats.positioning.percent_behind_ball;
            playerStatistics.percentInfrontBall = rawData.stats.positioning.percent_infront_ball;
            playerStatistics.percentMostBack = rawData.stats.positioning.percent_most_back;
            playerStatistics.percentMostForward = rawData.stats.positioning.percent_most_forward;
            playerStatistics.percentClosestToBall = rawData.stats.positioning.percent_closest_to_ball;
            playerStatistics.percentFarthestFromBall = rawData.stats.positioning.percent_farthest_from_ball;
            //demo stats
            playerStatistics.demosInflicted = rawData.stats.demo.inflicted;
            playerStatistics.demosTaken = rawData.stats.demo.taken;
            //movement stats
            playerStatistics.avg_speed = rawData.stats.movement.avg_speed;
            playerStatistics.total_distance = rawData.stats.movement.total_distance;
            playerStatistics.time_supersonic_speed = rawData.stats.movement.time_supersonic_speed;
            playerStatistics.time_boost_speed = rawData.stats.movement.time_boost_speed;
            playerStatistics.time_slow_speed = rawData.stats.movement.time_slow_speed;
            playerStatistics.time_ground = rawData.stats.movement.time_ground;
            playerStatistics.time_low_air = rawData.stats.movement.time_low_air;
            playerStatistics.time_high_air = rawData.stats.movement.time_high_air;
            playerStatistics.time_powerslide = rawData.stats.movement.time_powerslide;
            playerStatistics.count_powerslide = rawData.stats.movement.count_powerslide;
            playerStatistics.avg_powerslide_duration = rawData.stats.movement.avg_powerslide_duration;
            playerStatistics.avg_speed_percentage = rawData.stats.movement.avg_speed_percentage;
            playerStatistics.percent_slow_speed = rawData.stats.movement.percent_slow_speed;
            playerStatistics.percent_boost_speed = rawData.stats.movement.percent_boost_speed;
            playerStatistics.percent_supersonic_speed = rawData.stats.movement.percent_supersonic_speed;
            playerStatistics.percent_ground = rawData.stats.movement.percent_ground;
            playerStatistics.percent_low_air = rawData.stats.movement.percent_low_air;
            playerStatistics.percent_high_air = rawData.stats.movement.percent_high_air;

            return [playerCoreStats, playerStatistics];
        };

        for (const p of rawStats.blue.players) {
            const [core, stats] = await ParsePlayer(p, Color.BLUE);
            seriesReplay.playerCoreStats.add(core);
            seriesReplay.playerExtraStats.add(stats);
        }
        for (const p of rawStats.orange.players) {
            const [core, stats] = await ParsePlayer(p, Color.ORANGE);
            seriesReplay.playerCoreStats.add(core);
            seriesReplay.playerExtraStats.add(stats);
        }


        if (!isLeagueMatch) { // this is a scrim
            seriesReplay.winningTeam = await this.teamService.getTeamByName("FA");
        } else { //this is a fixture
            const winningPlayers = seriesReplay.playerCoreStats.getItems().filter(p => p.color === seriesReplay.winningColor);
            const losingPlayers = seriesReplay.playerCoreStats.getItems().filter(p => p.color !== seriesReplay.winningColor);

            const allWinners = winningPlayers.every(async p => await this.teamService.getTeamByDiscordId(p.player.discordId) === await this.teamService.getTeamByDiscordId(winningPlayers[0].player.discordId));
            const allLosers = losingPlayers.every(async p => await this.teamService.getTeamByDiscordId(p.player.discordId) === await this.teamService.getTeamByDiscordId(losingPlayers[0].player.discordId));

            if(!allWinners || !allLosers) {
                await this.dls.log("This replay is invalid as not all players on one of the teams belong to the same team\n" +
                    `Team 1: ${winningPlayers.map(p => p.player.name).join("/")}\n` +
                    `Team 2: ${losingPlayers.map(p => p.player.name).join("/")}`, "Wrong Player on Team in League Match");
                throw new Error("Wrong Player on Team in League Match");
            }

            const winTeam = await this.teamService.getTeamByDiscordId(winningPlayers[0].player.discordId);
            const lossTeam = await this.teamService.getTeamByDiscordId(losingPlayers[0].player.discordId);

            seriesReplay.winningTeam = await this.teamService.getTeamByDiscordId(winningPlayers[0].player.discordId);

            seriesReplay.teamStats.getItems().map(t =>{
                if (t.color === seriesReplay.winningColor){
                    t.team = winTeam;
                }else {
                    t.team = lossTeam;
                }
            });
        }
        return Promise.resolve(seriesReplay);
    };
}


export interface BallchasingUploadResponse {
    id: string,
    location: string,
    error?: string,
}