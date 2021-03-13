export interface BallchasingApiStatsDemo {
    inflicted: number;
    taken: number;
}

/*
 * Player Stats
 */
export interface BallchasingApiPlayerId {
    platform: string;
    id: string;
}

export interface BallchasingApiPlayerCamera {
    fov: number;
    height: number;
    pitch: number;
    distance: number;
    stiffness: number;
    swivel_speed: number;
    transition_speed: number;
}

export interface BallchasingApiPlayerStatsCore {
    shots: number;
    shots_against: number;
    goals: number;
    goals_against: number;
    saves: number;
    assists: number;
    score: number;
    mvp: boolean;
    shooting_percentage: number;
}

export interface BallchasingApiPlayerStatsBoost {
    bpm: number;
    bcpm: number;
    avg_amount: number;
    amount_collected: number;
    amount_stolen: number;
    amount_collected_big: number;
    amount_stolen_big: number;
    amount_collected_small: number;
    amount_stolen_small: number;
    count_collected_big: number;
    count_stolen_big: number;
    count_collected_small: number;
    count_stolen_small: number;
    amount_overfill: number;
    amount_overfill_stolen: number;
    amount_used_while_supersonic: number;
    time_zero_boost: number;
    percent_zero_boost: number;
    time_full_boost: number;
    percent_full_boost: number;
    time_boost_0_25: number;
    time_boost_25_50: number;
    time_boost_50_75: number;
    time_boost_75_100: number;
    percent_boost_0_25: number;
    percent_boost_25_50: number;
    percent_boost_50_75: number;
    percent_boost_75_100: number;
}

export interface BallchasingApiPlayerStatsMovement {
    avg_speed: number;
    total_distance: number;
    time_supersonic_speed: number;
    time_boost_speed: number;
    time_slow_speed: number;
    time_ground: number;
    time_low_air: number;
    time_high_air: number;
    time_powerslide: number;
    count_powerslide: number;
    avg_powerslide_duration: number;
    avg_speed_percentage: number;
    percent_slow_speed: number;
    percent_boost_speed: number;
    percent_supersonic_speed: number;
    percent_ground: number;
    percent_low_air: number;
    percent_high_air: number;
}

export interface BallchasingApiPlayerStatsPositioning {
    avg_distance_to_ball: number;
    avg_distance_to_ball_possession: number;
    avg_distance_to_ball_no_possession: number;
    avg_distance_to_mates?: number;
    time_defensive_third: number;
    time_neutral_third: number;
    time_offensive_third: number;
    time_defensive_half: number;
    time_offensive_half: number;
    time_behind_ball: number;
    time_infront_ball: number;
    time_most_back: number;
    time_most_forward: number;
    goals_against_while_last_defender: number;
    time_closest_to_ball: number;
    time_farthest_from_ball: number;
    percent_defensive_third: number;
    percent_offensive_third: number;
    percent_neutral_third: number;
    percent_defensive_half: number;
    percent_offensive_half: number;
    percent_behind_ball: number;
    percent_infront_ball: number;
    percent_most_back: number;
    percent_most_forward: number;
    percent_closest_to_ball: number;
    percent_farthest_from_ball: number;
}

export interface BallchasingApiPlayerStats {
    core: BallchasingApiPlayerStatsCore;
    boost: BallchasingApiPlayerStatsBoost;
    movement: BallchasingApiPlayerStatsMovement;
    positioning: BallchasingApiPlayerStatsPositioning;
    demo: BallchasingApiStatsDemo;
}

export interface BallchasingApiPlayer {
    start_time: number;
    end_time: number;
    name?: string;
    id: BallchasingApiPlayerId;
    mvp: boolean;
    car_id: number;
    car_name?: string;
    camera: BallchasingApiPlayerCamera;

    steering_sensitivity: number;
    stats: BallchasingApiPlayerStats;
}

/*
 * Team Stats
 */

export interface BallchasingApiTeamBallStats {
    possession_time: number;
    time_in_side: number;
}

export interface BallchasingApiTeamCoreStats {
    shots: number;
    shots_against: number;
    goals: number;
    goals_against: number;
    saves: number;
    assists: number;
    score: number;
    shooting_percentage: number;
}

export interface BallchasingApiTeamBoostStats {
    bpm: number;
    bcpm: number;
    avg_amount: number;
    amount_collected: number;
    amount_stolen: number;
    amount_collected_big: number;
    amount_stolen_big: number;
    amount_collected_small: number;
    amount_stolen_small: number;
    count_collected_big: number;
    count_stolen_big: number;
    count_collected_small: number;
    count_stolen_small: number;
    amount_overfill: number;
    amount_overfill_stolen: number;
    amount_used_while_supersonic: number;
    time_zero_boost: number;
    time_full_boost: number;
    time_boost_0_25: number;
    time_boost_25_50: number;
    time_boost_50_75: number;
    time_boost_75_100: number;
}

export interface BallchasingApiTeamMovementStats {
    total_distance: number;
    time_supersonic_speed: number;
    time_boost_speed: number;
    time_slow_speed: number;
    time_ground: number;
    time_low_air: number;
    time_high_air: number;
    time_powerslide: number;
    count_powerslide: number;
}

export interface BallchasingApiTeamPositionStats {
    time_defensive_third: number;
    time_neutral_third: number;
    time_offensive_third: number;
    time_defensive_half: number;
    time_offensive_half: number;
    time_behind_ball: number;
    time_infront_ball: number;
}

export interface BallchasingApiTeamStats {
    ball: BallchasingApiTeamBallStats;
    core: BallchasingApiTeamCoreStats;
    boost: BallchasingApiTeamBoostStats;
    movement: BallchasingApiTeamMovementStats;
    positioning: BallchasingApiTeamPositionStats;
    demo: BallchasingApiStatsDemo;
}

export interface BallchasingApiTeam {
    color: string;
    name?: string;
    players: BallchasingApiPlayer[];
    stats: BallchasingApiTeamStats;
}


/*
 * Metadata Objects
 */
export interface BallchasingApiUploader {
    steam_id: string;
    name: string;
    profile_url: string;
    avatar: string;
}

export interface BallchasingApiGroup {
    id: string;
    name: string;
    link: string;
}

export interface BallchasingApiResponse {
    id: string;
    link: string;
    created: string;
    uploader: BallchasingApiUploader;
    status: string;
    rocket_league_id: string;
    title: string;
    recorder?: string;

    map_code: string;
    map_name: string;

    match_type: string;
    team_size: number;

    playlist_id?: string;
    playlist_name?: string;

    duration: number;
    overtime: boolean;
    overtime_seconds : number;

    season: number;
    date: string;
    visibility: string;

    groups?: BallchasingApiGroup[];
    blue: BallchasingApiTeam;
    orange: BallchasingApiTeam;
}

