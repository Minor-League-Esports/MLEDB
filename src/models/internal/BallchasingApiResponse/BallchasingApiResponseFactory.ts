import {
    BallchasingApiGroup,
    BallchasingApiPlayer,
    BallchasingApiPlayerCamera,
    BallchasingApiPlayerId,
    BallchasingApiPlayerStats,
    BallchasingApiPlayerStatsBoost,
    BallchasingApiPlayerStatsCore,
    BallchasingApiPlayerStatsMovement,
    BallchasingApiPlayerStatsPositioning,
    BallchasingApiResponse,
    BallchasingApiStatsDemo,
    BallchasingApiTeam,
    BallchasingApiTeamBallStats,
    BallchasingApiTeamBoostStats,
    BallchasingApiTeamCoreStats,
    BallchasingApiTeamMovementStats,
    BallchasingApiTeamPositionStats,
    BallchasingApiTeamStats,
    BallchasingApiUploader,
} from "./BallchasingApiResponse";

// TODO: make error messages suck less in this file

/*
 * Player Stats
 */

function BallchasingApiStatsDemoFactory(input: unknown): BallchasingApiStatsDemo {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};
    if (data.hasOwnProperty("inflicted") && data.hasOwnProperty("taken")) {
        output.inflicted = Number.parseInt(data?.inflicted?.toString() ?? "0");
        output.taken = Number.parseInt(data?.taken?.toString() ?? "0");

        return output as BallchasingApiStatsDemo;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Stats Demo Factory");
    }
}

function BallchasingApiPlayerIdFactory(input: unknown): BallchasingApiPlayerId {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    if (data.hasOwnProperty("platform") && data.hasOwnProperty("id")) {
        output.platform = data.platform.toString();
        output.id = data.id.toString();

        return output as BallchasingApiPlayerId;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player ID Factory");
    }
}

function BallchasingApiPlayerStatsBoostFactory(input: unknown): BallchasingApiPlayerStatsBoost {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = data;
    if (
        data.hasOwnProperty("bpm") &&
        data.hasOwnProperty("bcpm") &&
        data.hasOwnProperty("avg_amount") &&
        data.hasOwnProperty("amount_collected") &&
        data.hasOwnProperty("amount_stolen") &&
        data.hasOwnProperty("amount_collected_big") &&
        data.hasOwnProperty("amount_stolen_big") &&
        data.hasOwnProperty("amount_collected_small") &&
        data.hasOwnProperty("amount_stolen_small") &&
        data.hasOwnProperty("count_collected_big") &&
        data.hasOwnProperty("count_stolen_big") &&
        data.hasOwnProperty("count_collected_small") &&
        data.hasOwnProperty("count_stolen_small") &&
        data.hasOwnProperty("amount_overfill") &&
        data.hasOwnProperty("amount_overfill_stolen") &&
        data.hasOwnProperty("amount_used_while_supersonic") &&
        data.hasOwnProperty("time_zero_boost") &&
        data.hasOwnProperty("percent_zero_boost") &&
        data.hasOwnProperty("time_full_boost") &&
        data.hasOwnProperty("percent_full_boost") &&
        data.hasOwnProperty("time_boost_0_25") &&
        data.hasOwnProperty("time_boost_25_50") &&
        data.hasOwnProperty("time_boost_50_75") &&
        data.hasOwnProperty("time_boost_75_100") &&
        data.hasOwnProperty("percent_boost_0_25") &&
        data.hasOwnProperty("percent_boost_25_50") &&
        data.hasOwnProperty("percent_boost_50_75") &&
        data.hasOwnProperty("percent_boost_75_100")
    ) {
        output.bpm = Number.parseInt(data?.bpm?.toString() ?? "0");
        output.bcpm = Number.parseFloat(data?.bcpm?.toString() ?? "0");
        output.avg_amount = Number.parseFloat(data?.avg_amount?.toString() ?? "0");
        output.amount_collected = Number.parseInt(data?.amount_collected?.toString() ?? "0");
        output.amount_stolen = Number.parseInt(data?.amount_stolen?.toString() ?? "0");
        output.amount_collected_big = Number.parseInt(data?.amount_collected_big?.toString() ?? "0");
        output.amount_stolen_big = Number.parseInt(data?.amount_stolen_big?.toString() ?? "0");
        output.amount_collected_small = Number.parseInt(data?.amount_collected_small?.toString() ?? "0");
        output.amount_stolen_small = Number.parseInt(data?.amount_stolen_small?.toString() ?? "0");
        output.count_collected_big = Number.parseInt(data?.count_collected_big?.toString() ?? "0");
        output.count_stolen_big = Number.parseInt(data?.count_stolen_big?.toString() ?? "0");
        output.count_collected_small = Number.parseInt(data?.count_collected_small?.toString() ?? "0");
        output.count_stolen_small = Number.parseInt(data?.count_stolen_small?.toString() ?? "0");
        output.amount_overfill = Number.parseInt(data?.amount_overfill?.toString() ?? "0");
        output.amount_overfill_stolen = Number.parseInt(data?.amount_overfill_stolen?.toString() ?? "0");
        output.amount_used_while_supersonic = Number.parseInt(data?.amount_used_while_supersonic?.toString() ?? "0");
        output.time_zero_boost = Number.parseFloat(data?.time_zero_boost?.toString() ?? "0");
        output.percent_zero_boost = Number.parseFloat(data?.percent_zero_boost?.toString() ?? "0");
        output.time_full_boost = Number.parseFloat(data?.time_full_boost?.toString() ?? "0");
        output.percent_full_boost = Number.parseFloat(data?.percent_full_boost?.toString() ?? "0");
        output.time_boost_0_25 = Number.parseFloat(data?.time_boost_0_25?.toString() ?? "0");
        output.time_boost_25_50 = Number.parseFloat(data?.time_boost_25_50?.toString() ?? "0");
        output.time_boost_50_75 = Number.parseFloat(data?.time_boost_50_75?.toString() ?? "0");
        output.time_boost_75_100 = Number.parseFloat(data?.time_boost_75_100?.toString() ?? "0");
        output.percent_boost_0_25 = Number.parseFloat(data?.percent_boost_0_25?.toString() ?? "0");
        output.percent_boost_25_50 = Number.parseFloat(data?.percent_boost_25_50?.toString() ?? "0");
        output.percent_boost_50_75 = Number.parseFloat(data?.percent_boost_50_75?.toString() ?? "0");
        output.percent_boost_75_100 = Number.parseFloat(data?.percent_boost_75_100?.toString() ?? "0");

        return output as BallchasingApiPlayerStatsBoost;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player Stats Boost Factory");
    }
}

function BallchasingApiPlayerStatsMovementFactory(input: unknown): BallchasingApiPlayerStatsMovement {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};
    if (
        data.hasOwnProperty("avg_speed") &&
        data.hasOwnProperty("total_distance") &&
        data.hasOwnProperty("time_supersonic_speed") &&
        data.hasOwnProperty("time_boost_speed") &&
        data.hasOwnProperty("time_slow_speed") &&
        data.hasOwnProperty("time_ground") &&
        data.hasOwnProperty("time_low_air") &&
        data.hasOwnProperty("time_high_air") &&
        data.hasOwnProperty("time_powerslide") &&
        data.hasOwnProperty("count_powerslide") &&
        data.hasOwnProperty("avg_powerslide_duration") &&
        data.hasOwnProperty("avg_speed_percentage") &&
        data.hasOwnProperty("percent_slow_speed") &&
        data.hasOwnProperty("percent_boost_speed") &&
        data.hasOwnProperty("percent_supersonic_speed") &&
        data.hasOwnProperty("percent_ground") &&
        data.hasOwnProperty("percent_low_air") &&
        data.hasOwnProperty("percent_high_air")
    ) {
        output.avg_speed = Number.parseInt(data?.avg_speed?.toString() ?? "0");
        output.total_distance = Number.parseInt(data?.total_distance?.toString() ?? "0");
        output.time_supersonic_speed = Number.parseFloat(data?.time_supersonic_speed?.toString() ?? "0");
        output.time_boost_speed = Number.parseFloat(data?.time_boost_speed?.toString() ?? "0");
        output.time_slow_speed = Number.parseFloat(data?.time_slow_speed?.toString() ?? "0");
        output.time_ground = Number.parseFloat(data?.time_ground?.toString() ?? "0");
        output.time_low_air = Number.parseFloat(data?.time_low_air?.toString() ?? "0");
        output.time_high_air = Number.parseFloat(data?.time_high_air?.toString() ?? "0");
        output.time_powerslide = Number.parseFloat(data?.time_powerslide?.toString() ?? "0");
        output.count_powerslide = Number.parseInt(data?.count_powerslide?.toString() ?? "0");
        output.avg_powerslide_duration = Number.parseFloat(data?.avg_powerslide_duration?.toString() ?? "0");
        output.avg_speed_percentage = Number.parseFloat(data?.avg_speed_percentage?.toString() ?? "0");
        output.percent_slow_speed = Number.parseFloat(data?.percent_slow_speed?.toString() ?? "0");
        output.percent_boost_speed = Number.parseFloat(data?.percent_boost_speed?.toString() ?? "0");
        output.percent_supersonic_speed = Number.parseFloat(data?.percent_supersonic_speed?.toString() ?? "0");
        output.percent_ground = Number.parseFloat(data?.percent_ground?.toString() ?? "0");
        output.percent_low_air = Number.parseFloat(data?.percent_low_air?.toString() ?? "0");
        output.percent_high_air = Number.parseFloat(data?.percent_high_air?.toString() ?? "0");

        return output as BallchasingApiPlayerStatsMovement;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player Stats Movement Factory");
    }
}

function BallchasingApiPlayerStatsPositioningFactory(input: unknown): BallchasingApiPlayerStatsPositioning {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    output.avg_distance_to_ball = Number.parseInt(data?.avg_distance_to_ball?.toString() ?? "0");
    output.avg_distance_to_ball_possession = Number.parseInt(data?.avg_distance_to_ball_possession?.toString() ?? "0");
    output.avg_distance_to_ball_no_possession = Number.parseInt(
        data?.avg_distance_to_ball_no_possession?.toString() ?? "0"
    );
    output.avg_distance_to_mates = Number.parseInt(data?.avg_distance_to_mates?.toString() ?? "0");
    output.time_defensive_third = Number.parseFloat(data?.time_defensive_third?.toString() ?? "0");
    output.time_neutral_third = Number.parseFloat(data?.time_neutral_third?.toString() ?? "0");
    output.time_offensive_third = Number.parseFloat(data?.time_offensive_third?.toString() ?? "0");
    output.time_defensive_half = Number.parseFloat(data?.time_defensive_half?.toString() ?? "0");
    output.time_offensive_half = Number.parseFloat(data?.time_offensive_half?.toString() ?? "0");
    output.time_behind_ball = Number.parseFloat(data?.time_behind_ball?.toString() ?? "0");
    output.time_infront_ball = Number.parseFloat(data?.time_infront_ball?.toString() ?? "0");
    output.time_most_back = Number.parseFloat(data?.time_most_back?.toString() ?? "0") ?? "0";
    output.time_most_forward = Number.parseFloat(data?.time_most_forward?.toString() ?? "0") ?? "0";
    output.goals_against_while_last_defender = Number.parseInt(
        data?.goals_against_while_last_defender?.toString() ?? "0"
    );
    output.time_closest_to_ball = Number.parseFloat(data?.time_closest_to_ball?.toString() ?? "0");
    output.time_farthest_from_ball = Number.parseFloat(data?.time_farthest_from_ball?.toString() ?? "0");
    output.percent_defensive_third = Number.parseFloat(data?.percent_defensive_third?.toString() ?? "0");
    output.percent_offensive_third = Number.parseFloat(data?.percent_offensive_third?.toString() ?? "0");
    output.percent_neutral_third = Number.parseFloat(data?.percent_neutral_third?.toString() ?? "0");
    output.percent_defensive_half = Number.parseFloat(data?.percent_defensive_half?.toString() ?? "0");
    output.percent_offensive_half = Number.parseFloat(data?.percent_offensive_half?.toString() ?? "0");
    output.percent_behind_ball = Number.parseFloat(data?.percent_behind_ball?.toString() ?? "0");
    output.percent_infront_ball = Number.parseFloat(data?.percent_infront_ball?.toString() ?? "0");
    output.percent_most_back = Number.parseFloat(data?.percent_most_back?.toString() ?? "0");
    output.percent_most_forward = Number.parseFloat(data?.percent_most_forward?.toString() ?? "0");
    output.percent_closest_to_ball = Number.parseFloat(data?.percent_closest_to_ball?.toString() ?? "0");
    output.percent_farthest_from_ball = Number.parseFloat(data?.percent_farthest_from_ball?.toString() ?? "0");
    return output as BallchasingApiPlayerStatsPositioning;
}

function BallchasingApiPlayerStatsFactory(input: unknown): BallchasingApiPlayerStats {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};
    if (
        data.hasOwnProperty("core") &&
        data.hasOwnProperty("boost") &&
        data.hasOwnProperty("movement") &&
        data.hasOwnProperty("positioning") &&
        data.hasOwnProperty("demo")
    ) {
        output.core = BallchasingApiPlayerStatsCoreFactory(data.core);
        output.boost = BallchasingApiPlayerStatsBoostFactory(data.boost);
        output.movement = BallchasingApiPlayerStatsMovementFactory(data.movement);
        output.positioning = BallchasingApiPlayerStatsPositioningFactory(data.positioning);
        output.demo = BallchasingApiStatsDemoFactory(data.demo);

        return output as BallchasingApiPlayerStats;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player Stats Factory");
    }
}

function BallchasingApiPlayerFactory(input: unknown): BallchasingApiPlayer {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    if (
        data.hasOwnProperty("start_time") &&
        data.hasOwnProperty("end_time") &&
        // && data.hasOwnProperty("name")
        data.hasOwnProperty("id") &&
        data.hasOwnProperty("car_id") &&
        //&& data.hasOwnProperty("car_name")
        data.hasOwnProperty("camera") &&
        data.hasOwnProperty("steering_sensitivity") &&
        data.hasOwnProperty("stats")
    ) {
        output.start_time = Number.parseFloat(data?.start_time?.toString() ?? "0");
        output.end_time = Number.parseFloat(data?.end_time?.toString() ?? "0");
        output.name = data.name?.toString();
        output.id = BallchasingApiPlayerIdFactory(data.id);
        output.mvp = data.hasOwnProperty("mvp");
        output.car_id = Number.parseInt(data?.car_id?.toString() ?? "0");
        output.car_name = data.car_name?.toString();
        output.camera = BallchasingApiPlayerCameraFactory(data.camera);
        output.steering_sensitivity = Number.parseFloat(data?.steering_sensitivity?.toString() ?? "0");
        output.stats = BallchasingApiPlayerStatsFactory(data.stats);

        return output as BallchasingApiPlayer;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player Factory");
    }
}

function BallchasingApiPlayerCameraFactory(input: unknown): BallchasingApiPlayerCamera {
    if (!input) throw new Error("Issue located in Ballchasing Api Player Camera Factory");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    if (
        data.hasOwnProperty("fov") &&
        data.hasOwnProperty("height") &&
        data.hasOwnProperty("pitch") &&
        data.hasOwnProperty("distance") &&
        data.hasOwnProperty("stiffness") &&
        data.hasOwnProperty("swivel_speed") &&
        data.hasOwnProperty("transition_speed")
    ) {
        output.fov = Number.parseInt(data?.fov?.toString() ?? "0");
        output.height = Number.parseInt(data?.height?.toString() ?? "0");
        output.pitch = Number.parseInt(data?.pitch?.toString() ?? "0");
        output.distance = Number.parseInt(data?.distance?.toString() ?? "0");
        output.stiffness = Number.parseFloat(data?.stiffness?.toString() ?? "0");
        output.swivel_speed = Number.parseInt(data?.swivel_speed?.toString() ?? "0");
        output.transition_speed = Number.parseFloat(data?.transition_speed?.toString() ?? "0");

        return output as BallchasingApiPlayerCamera;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player Camera Factory");
    }
}

function BallchasingApiPlayerStatsCoreFactory(input: unknown): BallchasingApiPlayerStatsCore {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    if (
        data.hasOwnProperty("shots") &&
        data.hasOwnProperty("shots_against") &&
        data.hasOwnProperty("goals") &&
        data.hasOwnProperty("goals_against") &&
        data.hasOwnProperty("saves") &&
        data.hasOwnProperty("assists") &&
        data.hasOwnProperty("score") &&
        data.hasOwnProperty("mvp") &&
        data.hasOwnProperty("shooting_percentage")
    ) {
        output.shots = Number.parseInt(data?.shots?.toString() ?? "0");
        output.shots_against = Number.parseInt(data?.shots_against?.toString() ?? "0");
        output.goals = Number.parseInt(data?.shots_against?.toString() ?? "0");
        output.goals_against = Number.parseInt(data?.goals_against?.toString() ?? "0");
        output.saves = Number.parseInt(data?.saves?.toString() ?? "0");
        output.assists = Number.parseInt(data?.assists?.toString() ?? "0");
        output.score = Number.parseInt(data?.score?.toString() ?? "0");
        output.mvp = data.mvp.toString().toLowerCase() === "true";
        output.shooting_percentage = Number.parseFloat(data?.score?.toString() ?? "0");

        return output as BallchasingApiPlayerStatsCore;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player Stats Core Factory");
    }
}

/*
 * Team Stats
 */
function BallchasingApiTeamBallStatsFactory(input: unknown): BallchasingApiTeamBallStats {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};
    output.possession_time = Number.parseFloat(data?.possession_time?.toString() ?? "0");
    output.time_in_side = Number.parseFloat(data?.time_in_side?.toString() ?? "0");
    return output as BallchasingApiTeamBallStats;
}

function BallchasingApiTeamCoreStatsFactory(input: unknown): BallchasingApiTeamCoreStats {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};
    if (
        data.hasOwnProperty("shots") &&
        data.hasOwnProperty("shots_against") &&
        data.hasOwnProperty("goals") &&
        data.hasOwnProperty("goals_against") &&
        data.hasOwnProperty("saves") &&
        data.hasOwnProperty("assists") &&
        data.hasOwnProperty("score") &&
        data.hasOwnProperty("shooting_percentage")
    ) {
        output.shots = Number.parseInt(data?.shots?.toString() ?? "0");
        output.shots_against = Number.parseInt(data?.shots_against?.toString() ?? "0");
        output.goals = Number.parseInt(data?.goals?.toString() ?? "0");
        output.goals_against = Number.parseInt(data?.goals_against?.toString() ?? "0");
        output.saves = Number.parseInt(data?.saves?.toString() ?? "0");
        output.assists = Number.parseInt(data?.assists?.toString() ?? "0");
        output.score = Number.parseInt(data?.score?.toString() ?? "0");
        output.shooting_percentage = Number.parseInt(data?.shooting_percentage?.toString() ?? "0");

        return output as BallchasingApiTeamCoreStats;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Core Stats Factory");
    }
}

function BallchasingApiTeamBoostStatsFactory(input: unknown): BallchasingApiTeamBoostStats {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    if (
        data.hasOwnProperty("bpm") &&
        data.hasOwnProperty("bcpm") &&
        data.hasOwnProperty("avg_amount") &&
        data.hasOwnProperty("amount_collected") &&
        data.hasOwnProperty("amount_stolen") &&
        data.hasOwnProperty("amount_collected_big") &&
        data.hasOwnProperty("amount_stolen_big") &&
        data.hasOwnProperty("amount_collected_small") &&
        data.hasOwnProperty("amount_stolen_small") &&
        data.hasOwnProperty("count_collected_big") &&
        data.hasOwnProperty("count_stolen_big") &&
        data.hasOwnProperty("count_collected_small") &&
        data.hasOwnProperty("count_stolen_small") &&
        data.hasOwnProperty("amount_overfill") &&
        data.hasOwnProperty("amount_overfill_stolen") &&
        data.hasOwnProperty("amount_used_while_supersonic") &&
        data.hasOwnProperty("time_zero_boost") &&
        data.hasOwnProperty("time_full_boost") &&
        data.hasOwnProperty("time_boost_0_25") &&
        data.hasOwnProperty("time_boost_25_50") &&
        data.hasOwnProperty("time_boost_50_75") &&
        data.hasOwnProperty("time_boost_75_100")
    ) {
        output.bpm = Number.parseInt(data?.bpm?.toString() ?? "0");
        output.bcpm = Number.parseFloat(data?.bcpm?.toString() ?? "0");
        output.avg_amount = Number.parseFloat(data?.avg_amount?.toString() ?? "0");
        output.amount_collected = Number.parseInt(data?.amount_collected?.toString() ?? "0");
        output.amount_stolen = Number.parseInt(data?.amount_stolen?.toString() ?? "0");
        output.amount_collected_big = Number.parseInt(data?.amount_collected_big?.toString() ?? "0");
        output.amount_collected_small = Number.parseInt(data?.amount_collected_small?.toString() ?? "0");
        output.amount_stolen_small = Number.parseInt(data?.amount_stolen_small?.toString() ?? "0");
        output.count_collected_big = Number.parseInt(data?.count_collected_big?.toString() ?? "0");
        output.count_stolen_big = Number.parseInt(data?.count_stolen_big?.toString() ?? "0");
        output.count_collected_small = Number.parseInt(data?.count_collected_small?.toString() ?? "0");
        output.count_stolen_small = Number.parseInt(data?.count_stolen_small?.toString() ?? "0");
        output.amount_overfill = Number.parseInt(data?.amount_overfill?.toString() ?? "0");
        output.amount_overfill_stolen = Number.parseInt(data?.amount_overfill_stolen?.toString() ?? "0");
        output.amount_used_while_supersonic = Number.parseInt(data?.amount_used_while_supersonic?.toString() ?? "0");
        output.time_zero_boost = Number.parseFloat(data?.time_zero_boost?.toString() ?? "0");
        output.time_full_boost = Number.parseFloat(data?.time_full_boost?.toString() ?? "0");
        output.time_boost_0_25 = Number.parseFloat(data?.time_boost_0_25?.toString() ?? "0");
        output.time_boost_25_50 = Number.parseFloat(data?.time_boost_25_50?.toString() ?? "0");
        output.time_boost_50_75 = Number.parseFloat(data?.time_boost_50_75?.toString() ?? "0");
        output.time_boost_75_100 = Number.parseFloat(data?.time_boost_75_100?.toString() ?? "0");
        return output as BallchasingApiTeamBoostStats;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Boost Stats Factory");
    }
}

function BallchasingApiTeamMovementStatsFactory(input: unknown): BallchasingApiTeamMovementStats {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    if (
        data.hasOwnProperty("total_distance") &&
        data.hasOwnProperty("time_supersonic_speed") &&
        data.hasOwnProperty("time_boost_speed") &&
        data.hasOwnProperty("time_slow_speed") &&
        data.hasOwnProperty("time_ground") &&
        data.hasOwnProperty("time_low_air") &&
        data.hasOwnProperty("time_high_air") &&
        data.hasOwnProperty("time_powerslide") &&
        data.hasOwnProperty("count_powerslide")
    ) {
        output.total_distance = Number.parseInt(data?.total_distance?.toString() ?? "0");
        output.time_supersonic_speed = Number.parseFloat(data?.time_supersonic_speed?.toString() ?? "0");
        output.time_boost_speed = Number.parseFloat(data?.time_boost_speed?.toString() ?? "0");
        output.time_slow_speed = Number.parseFloat(data?.time_slow_speed?.toString() ?? "0");
        output.time_ground = Number.parseFloat(data?.time_ground?.toString() ?? "0");
        output.time_low_air = Number.parseFloat(data?.time_low_air?.toString() ?? "0");
        output.time_high_air = Number.parseFloat(data?.time_high_air?.toString() ?? "0");
        output.time_powerslide = Number.parseFloat(data?.time_powerslide?.toString() ?? "0");
        output.count_powerslide = Number.parseInt(data?.count_powerslide?.toString() ?? "0");
        return output as BallchasingApiTeamMovementStats;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Movement Stats Factory");
    }
}

function BallchasingApiTeamPositionStatsFactory(input: unknown): BallchasingApiTeamPositionStats {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    if (
        data.hasOwnProperty("time_defensive_third") &&
        data.hasOwnProperty("time_neutral_third") &&
        data.hasOwnProperty("time_offensive_third") &&
        data.hasOwnProperty("time_defensive_half") &&
        data.hasOwnProperty("time_offensive_half") &&
        data.hasOwnProperty("time_behind_ball") &&
        data.hasOwnProperty("time_infront_ball")
    ) {
        output.time_defensive_third = Number.parseFloat(data?.time_defensive_third?.toString() ?? "0");
        output.time_neutral_third = Number.parseFloat(data?.time_neutral_third?.toString() ?? "0");
        output.time_offensive_third = Number.parseFloat(data?.time_offensive_third?.toString() ?? "0");
        output.time_defensive_half = Number.parseFloat(data?.time_defensive_half?.toString() ?? "0");
        output.time_offensive_half = Number.parseFloat(data?.time_offensive_half?.toString() ?? "0");
        output.time_behind_ball = Number.parseFloat(data?.time_behind_ball?.toString() ?? "0");
        output.time_infront_ball = Number.parseFloat(data?.time_infront_ball?.toString() ?? "0");

        return output as BallchasingApiTeamPositionStats;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Position Stats Factory");
    }
}

function BallchasingApiTeamStatsFactory(input: unknown): BallchasingApiTeamStats {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    if (
        data.hasOwnProperty("ball") &&
        data.hasOwnProperty("core") &&
        data.hasOwnProperty("boost") &&
        data.hasOwnProperty("movement") &&
        data.hasOwnProperty("positioning") &&
        data.hasOwnProperty("demo")
    ) {
        output.ball = BallchasingApiTeamBallStatsFactory(data.ball);
        output.core = BallchasingApiTeamCoreStatsFactory(data.core);
        output.boost = BallchasingApiTeamBoostStatsFactory(data.boost);
        output.movement = BallchasingApiTeamMovementStatsFactory(data.movement);
        output.positioning = BallchasingApiTeamPositionStatsFactory(data.positioning);
        output.demo = BallchasingApiStatsDemoFactory(data.demo);

        return output as BallchasingApiTeamStats;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Stats Factory");
    }
}

function BallchasingApiTeamFactory(input: unknown): BallchasingApiTeam {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    if (
        data.hasOwnProperty("color") &&
        data.hasOwnProperty("players") &&
        Array.isArray(data.players) &&
        data.hasOwnProperty("stats")
    ) {
        output.color = data.color.toString();
        output.name = data.name?.toString() ?? data.color.toString();
        output.players = data.players.map(BallchasingApiPlayerFactory);
        output.stats = BallchasingApiTeamStatsFactory(data.stats);

        return output as BallchasingApiTeam;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Factory");
    }
}

/*
 * Metadata Objects
 */
function BallchasingApiUploaderFactory(input: unknown): BallchasingApiUploader {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    if (
        data.hasOwnProperty("steam_id") &&
        data.hasOwnProperty("name") &&
        data.hasOwnProperty("profile_url") &&
        data.hasOwnProperty("avatar")
    ) {
        output.steam_id = data.steam_id.toString();
        output.name = data.name.toString();
        output.profile_url = data.profile_url.toString();
        output.avatar = data.avatar.toString();

        return output as BallchasingApiUploader;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Uploader Factory");
    }
}

function BallchasingApiGroupFactory(input: unknown): BallchasingApiGroup {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    if (data.hasOwnProperty("id") && data.hasOwnProperty("name") && data.hasOwnProperty("link")) {
        output.id = data.id.toString();
        output.name = data.name.toString();
        output.link = data.link.toString();

        return output as BallchasingApiGroup;
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Group Factory");
    }
}

export function BallchasingApiResponseFactory(input: unknown): BallchasingApiResponse {
    if (!input) throw new Error("Invalid input!");
    const data = Object.assign(input as Record<string, unknown>);
    const output: any = {};

    if (
        data.hasOwnProperty("id") &&
        data.hasOwnProperty("link") &&
        data.hasOwnProperty("created") &&
        data.hasOwnProperty("uploader") &&
        data.hasOwnProperty("status") &&
        data.hasOwnProperty("match_guid") &&
        data.hasOwnProperty("title") &&
        //&& data.hasOwnProperty("recorder")
        // && data.hasOwnProperty("map_code")
        // && data.hasOwnProperty("map_name")
        data.hasOwnProperty("match_type") &&
        data.hasOwnProperty("team_size") &&
        //&& data.hasOwnProperty("playlist_id")
        //&& data.hasOwnProperty("playlist_name")
        data.hasOwnProperty("duration") &&
        // && data.hasOwnProperty("overtime")
        data.hasOwnProperty("season") &&
        data.hasOwnProperty("date") &&
        data.hasOwnProperty("visibility") &&
        data.hasOwnProperty("blue") &&
        data.hasOwnProperty("orange")
    ) {
        output.id = data.id.toString();
        output.link = data.link.toString();
        output.created = Date.parse(data.created.toString());
        output.uploader = BallchasingApiUploaderFactory(data.uploader);
        output.status = data.status.toString();
        output.match_guid = data.match_guid.toString();
        output.title = data.title.toString();
        output.recorder = data.recorder?.toString();
        output.map_code = data.map_code?.toString();
        output.map_name = data.map_name?.toString();
        output.match_type = data.match_type.toString();
        output.team_size = Number.parseInt(data?.team_size?.toString() ?? "0");
        output.playlist_id = data.playlist_id?.toString();
        output.playlist_name = data.playlist_name?.toString();
        output.duration = Number.parseInt(data?.duration?.toString() ?? "0");
        output.overtime = data.overtime?.toString().toLowerCase() === "true";
        if (output.overtime) {
            output.overtime_seconds = Number.parseInt(data.overtime_seconds);
        } else {
            output.overtime_seconds = 0;
        }
        output.season = Number.parseInt(data?.season?.toString() ?? "0");
        output.date = new Date(data.date.toString());
        output.visibility = data.visibility.toString();
        if (data.hasOwnProperty("groups") && Array.isArray(data.groups)) {
            output.groups = data.groups.map(BallchasingApiGroupFactory);
        }

        output.blue = BallchasingApiTeamFactory(data.blue);
        output.orange = BallchasingApiTeamFactory(data.orange);
    } else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Response Factory");
    }

    return data as BallchasingApiResponse;
}
