"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BallchasingService = void 0;
const inversify_1 = require("inversify");
const superagent_1 = __importDefault(require("superagent"));
const BallchasingApiResponseFactory_1 = require("../../models/internal/BallchasingApiResponse/BallchasingApiResponseFactory");
const SeriesReplay_type_1 = require("../../models/db/SeriesReplay/SeriesReplay.type");
const Map_1 = require("../../models/db/Enums/Map");
const TeamCoreStats_type_1 = require("../../models/db/TeamCoreStats/TeamCoreStats.type");
const PlayerStatsCore_type_1 = require("../../models/db/PlayerStatsCore/PlayerStatsCore.type");
const PlayerStats_type_1 = require("../../models/db/PlayerStats/PlayerStats.type");
const Color_1 = require("../../models/db/Enums/Color");
const types_1 = require("../types");
const Platform_1 = require("../../models/db/Enums/Platform");
const RateLimit_1 = require("./RateLimit");
const rateLimitDuration = process.env.NODE_ENV === "production" ? 100 : 500;
let BallchasingService = class BallchasingService {
    constructor() {
        this.ballchasingMapLookup = new Map([
            ["underwater_p", Map_1.Map.AQUADOME],
            ["park_p", Map_1.Map.BECKWITH_PARK],
            ["park_night_p", Map_1.Map.BECKWITH_PARK_MIDNIGHT],
            ["park_rainy_p", Map_1.Map.BECKWITH_PARK_STORMY],
            ["cs_p", Map_1.Map.CHAMPIONS_FIELD],
            ["cs_day_p", Map_1.Map.CHAMPIONS_FIELD_DAY],
            ["stadium_p", Map_1.Map.DFH_STADIUM],
            ["stadium_day_p", Map_1.Map.DFH_STADIUM_DAY],
            ["stadium_winter_p", Map_1.Map.DFH_STADIUM_SNOWY],
            ["stadium_foggy_p", Map_1.Map.DFH_STADIUM_STORMY],
            ["farm_p", Map_1.Map.FARMSTEAD],
            ["farm_night_p", Map_1.Map.FARMSTEAD_NIGHT],
            ["eurostadium_p", Map_1.Map.MANNFIELD],
            ["eurostadium_night_p", Map_1.Map.MANNFIELD_NIGHT],
            ["eurostadium_snownight_p", Map_1.Map.MANNFIELD_SNOWY],
            ["eurostadium_rainy_p", Map_1.Map.MANNFIELD_STORMY],
            ["neotokyo_standard_p", Map_1.Map.NEO_TOKYO],
            ["beach_p", Map_1.Map.SALTY_SHORES],
            ["beach_night_p", Map_1.Map.SALTY_SHORES_NIGHT],
            ["arc_p", Map_1.Map.STARBASE_ARC],
            ["chn_stadium_p", Map_1.Map.FORBIDDEN_TEMPLE],
            ["trainstation_p", Map_1.Map.URBAN_CENTRAL],
            ["trainstation_dawn_p", Map_1.Map.URBAN_CENTRAL_DAWN],
            ["trainstation_night_p", Map_1.Map.URBAN_CENTRAL_NIGHT],
            ["utopiastadium_p", Map_1.Map.UTOPIA_COLISEUM],
            ["utopiastadium_dusk_p", Map_1.Map.UTOPIA_COLISEUM_DUSK],
            ["utopiastadium_snow_p", Map_1.Map.UTOPIA_COLISEUM_SNOWY],
            ["wasteland_s_p", Map_1.Map.WASTELAND],
            ["wasteland_night_s_p", Map_1.Map.WASTELAND_NIGHT],
            ["cs_hw_p", Map_1.Map.RIVALS_ARENA]
        ]);
        this.platformLookup = new Map([
            ["XBox", Platform_1.Platform.XBOX],
            ["PS4", Platform_1.Platform.PS4],
            ["steam", Platform_1.Platform.STEAM],
            ["epic", Platform_1.Platform.EPIC]
        ]);
        this.mapReplayStats = async (rawStats, isLeagueMatch = false) => {
            var _a, _b;
            const seriesReplay = new SeriesReplay_type_1.SeriesReplay();
            seriesReplay.map = (_a = this.ballchasingMapLookup.get(rawStats.map_code)) !== null && _a !== void 0 ? _a : Map_1.Map.UNKNOWN;
            seriesReplay.matchGuid = rawStats.match_guid;
            seriesReplay.ballchasingId = rawStats.id;
            seriesReplay.duration = rawStats.duration;
            seriesReplay.overtime = rawStats.overtime;
            seriesReplay.overtimeSeconds = (_b = rawStats.overtime_seconds) !== null && _b !== void 0 ? _b : 0;
            seriesReplay.played = new Date(rawStats.date);
            const ParseTeam = async (rawData, color) => {
                const aTeamCoreStats = new TeamCoreStats_type_1.TeamCoreStats();
                aTeamCoreStats.color = color;
                aTeamCoreStats.team = await this.teamService.getTeamByName("FA");
                aTeamCoreStats.goals = rawData.stats.core.goals;
                aTeamCoreStats.goals_against = rawData.stats.core.goals_against;
                aTeamCoreStats.possession_time = rawData.stats.ball.possession_time;
                aTeamCoreStats.time_in_side = rawData.stats.ball.time_in_side;
                return aTeamCoreStats;
            };
            seriesReplay.teamStats.add(await ParseTeam(rawStats.blue, Color_1.Color.BLUE));
            seriesReplay.teamStats.add(await ParseTeam(rawStats.orange, Color_1.Color.ORANGE));
            const teams = seriesReplay.teamStats.getItems();
            seriesReplay.winningColor = teams[0].goals > teams[1].goals ? teams[0].color : teams[1].color;
            const ParsePlayer = async (rawData, color) => {
                var _a, _b, _c, _d, _e, _f;
                const playerCoreStats = new PlayerStatsCore_type_1.PlayerStatsCore();
                const playerStatistics = new PlayerStats_type_1.PlayerStats();
                //player core stats.
                playerCoreStats.color = color;
                try {
                    let platform_id;
                    if (rawData.id.platform === "steam" || rawData.id.platform === "epic") {
                        platform_id = rawData.id.id;
                    }
                    else {
                        platform_id = (_a = rawData.name) !== null && _a !== void 0 ? _a : "";
                    }
                    const playerAccount = await this.playerAccountService.getPlayerAccountByPlatformId(platform_id);
                    const player = await this.playerService.getPlayerById(playerAccount.player.id);
                    playerCoreStats.player = player;
                    playerStatistics.player = player;
                }
                catch (e) {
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
                playerCoreStats.mvp = (_b = rawData.stats.core.mvp) !== null && _b !== void 0 ? _b : false;
                playerCoreStats.mvpr = playerCoreStats.goals
                    + (playerCoreStats.assists * 0.75)
                    + (playerCoreStats.saves * 0.60)
                    + (playerCoreStats.shots / 3);
                //playerextrastats
                playerStatistics.startTime = rawData.start_time;
                playerStatistics.endTime = rawData.end_time;
                playerStatistics.carName = (_c = rawData.car_name) !== null && _c !== void 0 ? _c : "NA";
                playerStatistics.carId = rawData.car_id;
                playerStatistics.steeringSensitivity = rawData.steering_sensitivity;
                playerStatistics.playerPlatform = (_d = this.platformLookup.get(rawData.id.platform)) !== null && _d !== void 0 ? _d : Platform_1.Platform.UNKNOWN;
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
                playerStatistics.avgDistanceToMates = (_e = rawData.stats.positioning.avg_distance_to_mates) !== null && _e !== void 0 ? _e : 0;
                playerStatistics.timeDefensiveThird = rawData.stats.positioning.time_defensive_third;
                playerStatistics.timeNeutralThird = rawData.stats.positioning.time_neutral_third;
                playerStatistics.timeOffensiveThird = rawData.stats.positioning.time_offensive_third;
                playerStatistics.timeDefensiveHalf = rawData.stats.positioning.time_defensive_half;
                playerStatistics.timeOffensiveHalf = rawData.stats.positioning.time_offensive_half;
                playerStatistics.timeBehindBall = rawData.stats.positioning.time_behind_ball;
                playerStatistics.timeInfrontBall = rawData.stats.positioning.time_infront_ball;
                playerStatistics.timeMostBack = rawData.stats.positioning.time_most_back;
                playerStatistics.timeMostForward = rawData.stats.positioning.time_most_forward;
                playerStatistics.goalsAgainstWhileLastDefender = (_f = rawData.stats.positioning.goals_against_while_last_defender) !== null && _f !== void 0 ? _f : 0;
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
                const [core, stats] = await ParsePlayer(p, Color_1.Color.BLUE);
                seriesReplay.playerCoreStats.add(core);
                seriesReplay.playerExtraStats.add(stats);
            }
            for (const p of rawStats.orange.players) {
                const [core, stats] = await ParsePlayer(p, Color_1.Color.ORANGE);
                seriesReplay.playerCoreStats.add(core);
                seriesReplay.playerExtraStats.add(stats);
            }
            if (!isLeagueMatch) { // this is a scrim
                seriesReplay.winningTeam = await this.teamService.getTeamByName("FA");
            }
            else { //this is a fixture
                //get collections of players on the winning team and losing team.
                const winningPlayers = seriesReplay.playerCoreStats.getItems().filter(p => p.color === seriesReplay.winningColor);
                const losingPlayers = seriesReplay.playerCoreStats.getItems().filter(p => p.color !== seriesReplay.winningColor);
                const [winningTeam, losingTeam] = await Promise.all([
                    this.teamService.getTeamByPlayerDiscordId(winningPlayers[0].player.discordId),
                    this.teamService.getTeamByPlayerDiscordId(losingPlayers[0].player.discordId)
                ]);
                //make sure all winners are on the same team, and all losers on the same team
                const [allWinners, allLosers] = await Promise.all([
                    Promise.all(winningPlayers.map(async (p) => await this.teamService.getTeamByPlayerDiscordId(p.player.discordId) === winningTeam)),
                    Promise.all(losingPlayers.map(async (p) => await this.teamService.getTeamByPlayerDiscordId(p.player.discordId) === losingTeam))
                ]);
                //throw error if this is false.
                if (!allWinners.every(p => p) || !allLosers.every(p => p)) {
                    await this.ls.log("This replay is invalid as not all players on one of the teams belong to the same team\n" +
                        `Team 1: ${winningPlayers.map(p => p.player.name).join("/")}\n` +
                        `Team 2: ${losingPlayers.map(p => p.player.name).join("/")}`, "Wrong Player on Team in League Match");
                    throw new Error("Wrong Player on Team in League Match");
                }
                //map team to the team on the team stats portion because we finally have them.
                seriesReplay.winningTeam = winningTeam.name;
                seriesReplay.teamStats.getItems().map(t => {
                    if (t.color === seriesReplay.winningColor) {
                        t.team = winningTeam;
                    }
                    else {
                        t.team = losingTeam;
                    }
                });
            }
            return Promise.resolve(seriesReplay);
        };
        const key = process.env["ballchasingApiKey"];
        if (!key) {
            throw new Error("Could not initialize Ballchasing Service: Missing API Key!");
        }
        this.apiKey = key;
    }
    async ping() {
        let response = undefined;
        try {
            response = await superagent_1.default.get("https://ballchasing.com/api")
                .set({
                Authorization: this.apiKey
            });
        }
        finally {
            this.lastRequest = new Date().getTime();
        }
        if (!response) {
            throw new Error("Response missing!");
        }
        return response;
    }
    async uploadReplay(file, filename = "mle.replay") {
        const response = await superagent_1.default
            .post("https://ballchasing.com/api/v2/upload")
            .attach("file", file, { contentType: "binary/octet-stream", filename })
            .type("multipart/form-data")
            .set("Authorization", this.apiKey)
            .ok(res => res.status === 409 || res.status === 201);
        if (!response) {
            throw new Error("Response missing!");
        }
        if (response.body.hasOwnProperty("id") && response.body.hasOwnProperty("location"))
            return response.body;
        else
            throw new Error("Malformed response from ballchasing API service");
    }
    async downloadReplay(replayId) {
        const response = await superagent_1.default
            .get(`https://ballchasing.com/api/replays/${replayId}`)
            .set("Authorization", this.apiKey);
        if (!response) {
            throw new Error("Response missing!");
        }
        return response;
    }
    async getReplayStats(replayId, depth = 0) {
        if (depth > 3) {
            throw new Error("Replay took too long to process");
        }
        const response = await superagent_1.default
            .get(`https://ballchasing.com/api/replays/${replayId}`)
            .set("Authorization", this.apiKey);
        if (!response) {
            throw new Error("Response missing!");
        }
        if (response.body.hasOwnProperty("status") && response.body.status === "pending") {
            // Retry in 10 seconds
            const sleep = (ms) => new Promise(r => setTimeout(r, ms));
            await sleep(10000);
            await this.ls.log("Retrying...");
            return await this.getReplayStats(replayId, depth + 1);
        }
        else {
            try {
                return (0, BallchasingApiResponseFactory_1.BallchasingApiResponseFactory)(response.body);
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.reportException(e, "Failed to Parse Replay File");
                throw e;
            }
        }
    }
    async getReplayStatsFromResponse(response) {
        try {
            return (0, BallchasingApiResponseFactory_1.BallchasingApiResponseFactory)(response.body);
        }
        catch (e) {
            if (!(e instanceof Error))
                throw e;
            await this.ls.reportException(e, "Failed to Parse Replay File");
            throw e;
        }
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerAccountService),
    __metadata("design:type", Object)
], BallchasingService.prototype, "playerAccountService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.TeamService),
    __metadata("design:type", Object)
], BallchasingService.prototype, "teamService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], BallchasingService.prototype, "playerService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], BallchasingService.prototype, "ls", void 0);
__decorate([
    (0, RateLimit_1.RateLimit)(rateLimitDuration),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], BallchasingService.prototype, "ping", null);
__decorate([
    (0, RateLimit_1.RateLimit)(rateLimitDuration),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Buffer, Object]),
    __metadata("design:returntype", Promise)
], BallchasingService.prototype, "uploadReplay", null);
__decorate([
    (0, RateLimit_1.RateLimit)(rateLimitDuration),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], BallchasingService.prototype, "downloadReplay", null);
__decorate([
    (0, RateLimit_1.RateLimit)(rateLimitDuration),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], BallchasingService.prototype, "getReplayStats", null);
BallchasingService = __decorate([
    (0, inversify_1.injectable)(),
    __metadata("design:paramtypes", [])
], BallchasingService);
exports.BallchasingService = BallchasingService;
