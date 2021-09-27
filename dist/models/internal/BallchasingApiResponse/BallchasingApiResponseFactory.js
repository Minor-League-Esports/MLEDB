"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BallchasingApiResponseFactory = void 0;
// TODO: make error messages suck less in this file
/*
 * Player Stats
 */
function BallchasingApiStatsDemoFactory(input) {
    var _a, _b, _c, _d;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("inflicted")
        && data.hasOwnProperty("taken")) {
        output.inflicted = Number.parseInt((_b = (_a = data === null || data === void 0 ? void 0 : data.inflicted) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : "0");
        output.taken = Number.parseInt((_d = (_c = data === null || data === void 0 ? void 0 : data.taken) === null || _c === void 0 ? void 0 : _c.toString()) !== null && _d !== void 0 ? _d : "0");
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Stats Demo Factory");
    }
}
function BallchasingApiPlayerIdFactory(input) {
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("platform")
        && data.hasOwnProperty("id")) {
        output.platform = data.platform.toString();
        output.id = data.id.toString();
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player ID Factory");
    }
}
function BallchasingApiPlayerStatsBoostFactory(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0, _1, _2, _3, _4, _5, _6, _7, _8, _9, _10, _11, _12, _13, _14, _15, _16, _17, _18, _19, _20, _21, _22, _23, _24, _25, _26, _27, _28, _29, _30, _31;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = data;
    if (data.hasOwnProperty("bpm")
        && data.hasOwnProperty("bcpm")
        && data.hasOwnProperty("avg_amount")
        && data.hasOwnProperty("amount_collected")
        && data.hasOwnProperty("amount_stolen")
        && data.hasOwnProperty("amount_collected_big")
        && data.hasOwnProperty("amount_stolen_big")
        && data.hasOwnProperty("amount_collected_small")
        && data.hasOwnProperty("amount_stolen_small")
        && data.hasOwnProperty("count_collected_big")
        && data.hasOwnProperty("count_stolen_big")
        && data.hasOwnProperty("count_collected_small")
        && data.hasOwnProperty("count_stolen_small")
        && data.hasOwnProperty("amount_overfill")
        && data.hasOwnProperty("amount_overfill_stolen")
        && data.hasOwnProperty("amount_used_while_supersonic")
        && data.hasOwnProperty("time_zero_boost")
        && data.hasOwnProperty("percent_zero_boost")
        && data.hasOwnProperty("time_full_boost")
        && data.hasOwnProperty("percent_full_boost")
        && data.hasOwnProperty("time_boost_0_25")
        && data.hasOwnProperty("time_boost_25_50")
        && data.hasOwnProperty("time_boost_50_75")
        && data.hasOwnProperty("time_boost_75_100")
        && data.hasOwnProperty("percent_boost_0_25")
        && data.hasOwnProperty("percent_boost_25_50")
        && data.hasOwnProperty("percent_boost_50_75")
        && data.hasOwnProperty("percent_boost_75_100")) {
        output.bpm = Number.parseInt((_b = (_a = data === null || data === void 0 ? void 0 : data.bpm) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : "0");
        output.bcpm = Number.parseFloat((_d = (_c = data === null || data === void 0 ? void 0 : data.bcpm) === null || _c === void 0 ? void 0 : _c.toString()) !== null && _d !== void 0 ? _d : "0");
        output.avg_amount = Number.parseFloat((_f = (_e = data === null || data === void 0 ? void 0 : data.avg_amount) === null || _e === void 0 ? void 0 : _e.toString()) !== null && _f !== void 0 ? _f : "0");
        output.amount_collected = Number.parseInt((_h = (_g = data === null || data === void 0 ? void 0 : data.amount_collected) === null || _g === void 0 ? void 0 : _g.toString()) !== null && _h !== void 0 ? _h : "0");
        output.amount_stolen = Number.parseInt((_k = (_j = data === null || data === void 0 ? void 0 : data.amount_stolen) === null || _j === void 0 ? void 0 : _j.toString()) !== null && _k !== void 0 ? _k : "0");
        output.amount_collected_big = Number.parseInt((_m = (_l = data === null || data === void 0 ? void 0 : data.amount_collected_big) === null || _l === void 0 ? void 0 : _l.toString()) !== null && _m !== void 0 ? _m : "0");
        output.amount_stolen_big = Number.parseInt((_p = (_o = data === null || data === void 0 ? void 0 : data.amount_stolen_big) === null || _o === void 0 ? void 0 : _o.toString()) !== null && _p !== void 0 ? _p : "0");
        output.amount_collected_small = Number.parseInt((_r = (_q = data === null || data === void 0 ? void 0 : data.amount_collected_small) === null || _q === void 0 ? void 0 : _q.toString()) !== null && _r !== void 0 ? _r : "0");
        output.amount_stolen_small = Number.parseInt((_t = (_s = data === null || data === void 0 ? void 0 : data.amount_stolen_small) === null || _s === void 0 ? void 0 : _s.toString()) !== null && _t !== void 0 ? _t : "0");
        output.count_collected_big = Number.parseInt((_v = (_u = data === null || data === void 0 ? void 0 : data.count_collected_big) === null || _u === void 0 ? void 0 : _u.toString()) !== null && _v !== void 0 ? _v : "0");
        output.count_stolen_big = Number.parseInt((_x = (_w = data === null || data === void 0 ? void 0 : data.count_stolen_big) === null || _w === void 0 ? void 0 : _w.toString()) !== null && _x !== void 0 ? _x : "0");
        output.count_collected_small = Number.parseInt((_z = (_y = data === null || data === void 0 ? void 0 : data.count_collected_small) === null || _y === void 0 ? void 0 : _y.toString()) !== null && _z !== void 0 ? _z : "0");
        output.count_stolen_small = Number.parseInt((_1 = (_0 = data === null || data === void 0 ? void 0 : data.count_stolen_small) === null || _0 === void 0 ? void 0 : _0.toString()) !== null && _1 !== void 0 ? _1 : "0");
        output.amount_overfill = Number.parseInt((_3 = (_2 = data === null || data === void 0 ? void 0 : data.amount_overfill) === null || _2 === void 0 ? void 0 : _2.toString()) !== null && _3 !== void 0 ? _3 : "0");
        output.amount_overfill_stolen = Number.parseInt((_5 = (_4 = data === null || data === void 0 ? void 0 : data.amount_overfill_stolen) === null || _4 === void 0 ? void 0 : _4.toString()) !== null && _5 !== void 0 ? _5 : "0");
        output.amount_used_while_supersonic = Number.parseInt((_7 = (_6 = data === null || data === void 0 ? void 0 : data.amount_used_while_supersonic) === null || _6 === void 0 ? void 0 : _6.toString()) !== null && _7 !== void 0 ? _7 : "0");
        output.time_zero_boost = Number.parseFloat((_9 = (_8 = data === null || data === void 0 ? void 0 : data.time_zero_boost) === null || _8 === void 0 ? void 0 : _8.toString()) !== null && _9 !== void 0 ? _9 : "0");
        output.percent_zero_boost = Number.parseFloat((_11 = (_10 = data === null || data === void 0 ? void 0 : data.percent_zero_boost) === null || _10 === void 0 ? void 0 : _10.toString()) !== null && _11 !== void 0 ? _11 : "0");
        output.time_full_boost = Number.parseFloat((_13 = (_12 = data === null || data === void 0 ? void 0 : data.time_full_boost) === null || _12 === void 0 ? void 0 : _12.toString()) !== null && _13 !== void 0 ? _13 : "0");
        output.percent_full_boost = Number.parseFloat((_15 = (_14 = data === null || data === void 0 ? void 0 : data.percent_full_boost) === null || _14 === void 0 ? void 0 : _14.toString()) !== null && _15 !== void 0 ? _15 : "0");
        output.time_boost_0_25 = Number.parseFloat((_17 = (_16 = data === null || data === void 0 ? void 0 : data.time_boost_0_25) === null || _16 === void 0 ? void 0 : _16.toString()) !== null && _17 !== void 0 ? _17 : "0");
        output.time_boost_25_50 = Number.parseFloat((_19 = (_18 = data === null || data === void 0 ? void 0 : data.time_boost_25_50) === null || _18 === void 0 ? void 0 : _18.toString()) !== null && _19 !== void 0 ? _19 : "0");
        output.time_boost_50_75 = Number.parseFloat((_21 = (_20 = data === null || data === void 0 ? void 0 : data.time_boost_50_75) === null || _20 === void 0 ? void 0 : _20.toString()) !== null && _21 !== void 0 ? _21 : "0");
        output.time_boost_75_100 = Number.parseFloat((_23 = (_22 = data === null || data === void 0 ? void 0 : data.time_boost_75_100) === null || _22 === void 0 ? void 0 : _22.toString()) !== null && _23 !== void 0 ? _23 : "0");
        output.percent_boost_0_25 = Number.parseFloat((_25 = (_24 = data === null || data === void 0 ? void 0 : data.percent_boost_0_25) === null || _24 === void 0 ? void 0 : _24.toString()) !== null && _25 !== void 0 ? _25 : "0");
        output.percent_boost_25_50 = Number.parseFloat((_27 = (_26 = data === null || data === void 0 ? void 0 : data.percent_boost_25_50) === null || _26 === void 0 ? void 0 : _26.toString()) !== null && _27 !== void 0 ? _27 : "0");
        output.percent_boost_50_75 = Number.parseFloat((_29 = (_28 = data === null || data === void 0 ? void 0 : data.percent_boost_50_75) === null || _28 === void 0 ? void 0 : _28.toString()) !== null && _29 !== void 0 ? _29 : "0");
        output.percent_boost_75_100 = Number.parseFloat((_31 = (_30 = data === null || data === void 0 ? void 0 : data.percent_boost_75_100) === null || _30 === void 0 ? void 0 : _30.toString()) !== null && _31 !== void 0 ? _31 : "0");
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player Stats Boost Factory");
    }
}
function BallchasingApiPlayerStatsMovementFactory(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0, _1, _2, _3, _4, _5, _6, _7, _8, _9, _10, _11;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("avg_speed")
        && data.hasOwnProperty("total_distance")
        && data.hasOwnProperty("time_supersonic_speed")
        && data.hasOwnProperty("time_boost_speed")
        && data.hasOwnProperty("time_slow_speed")
        && data.hasOwnProperty("time_ground")
        && data.hasOwnProperty("time_low_air")
        && data.hasOwnProperty("time_high_air")
        && data.hasOwnProperty("time_powerslide")
        && data.hasOwnProperty("count_powerslide")
        && data.hasOwnProperty("avg_powerslide_duration")
        && data.hasOwnProperty("avg_speed_percentage")
        && data.hasOwnProperty("percent_slow_speed")
        && data.hasOwnProperty("percent_boost_speed")
        && data.hasOwnProperty("percent_supersonic_speed")
        && data.hasOwnProperty("percent_ground")
        && data.hasOwnProperty("percent_low_air")
        && data.hasOwnProperty("percent_high_air")) {
        output.avg_speed = Number.parseInt((_b = (_a = data === null || data === void 0 ? void 0 : data.avg_speed) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : "0");
        output.total_distance = Number.parseInt((_d = (_c = data === null || data === void 0 ? void 0 : data.total_distance) === null || _c === void 0 ? void 0 : _c.toString()) !== null && _d !== void 0 ? _d : "0");
        output.time_supersonic_speed = Number.parseFloat((_f = (_e = data === null || data === void 0 ? void 0 : data.time_supersonic_speed) === null || _e === void 0 ? void 0 : _e.toString()) !== null && _f !== void 0 ? _f : "0");
        output.time_boost_speed = Number.parseFloat((_h = (_g = data === null || data === void 0 ? void 0 : data.time_boost_speed) === null || _g === void 0 ? void 0 : _g.toString()) !== null && _h !== void 0 ? _h : "0");
        output.time_slow_speed = Number.parseFloat((_k = (_j = data === null || data === void 0 ? void 0 : data.time_slow_speed) === null || _j === void 0 ? void 0 : _j.toString()) !== null && _k !== void 0 ? _k : "0");
        output.time_ground = Number.parseFloat((_m = (_l = data === null || data === void 0 ? void 0 : data.time_ground) === null || _l === void 0 ? void 0 : _l.toString()) !== null && _m !== void 0 ? _m : "0");
        output.time_low_air = Number.parseFloat((_p = (_o = data === null || data === void 0 ? void 0 : data.time_low_air) === null || _o === void 0 ? void 0 : _o.toString()) !== null && _p !== void 0 ? _p : "0");
        output.time_high_air = Number.parseFloat((_r = (_q = data === null || data === void 0 ? void 0 : data.time_high_air) === null || _q === void 0 ? void 0 : _q.toString()) !== null && _r !== void 0 ? _r : "0");
        output.time_powerslide = Number.parseFloat((_t = (_s = data === null || data === void 0 ? void 0 : data.time_powerslide) === null || _s === void 0 ? void 0 : _s.toString()) !== null && _t !== void 0 ? _t : "0");
        output.count_powerslide = Number.parseInt((_v = (_u = data === null || data === void 0 ? void 0 : data.count_powerslide) === null || _u === void 0 ? void 0 : _u.toString()) !== null && _v !== void 0 ? _v : "0");
        output.avg_powerslide_duration = Number.parseFloat((_x = (_w = data === null || data === void 0 ? void 0 : data.avg_powerslide_duration) === null || _w === void 0 ? void 0 : _w.toString()) !== null && _x !== void 0 ? _x : "0");
        output.avg_speed_percentage = Number.parseFloat((_z = (_y = data === null || data === void 0 ? void 0 : data.avg_speed_percentage) === null || _y === void 0 ? void 0 : _y.toString()) !== null && _z !== void 0 ? _z : "0");
        output.percent_slow_speed = Number.parseFloat((_1 = (_0 = data === null || data === void 0 ? void 0 : data.percent_slow_speed) === null || _0 === void 0 ? void 0 : _0.toString()) !== null && _1 !== void 0 ? _1 : "0");
        output.percent_boost_speed = Number.parseFloat((_3 = (_2 = data === null || data === void 0 ? void 0 : data.percent_boost_speed) === null || _2 === void 0 ? void 0 : _2.toString()) !== null && _3 !== void 0 ? _3 : "0");
        output.percent_supersonic_speed = Number.parseFloat((_5 = (_4 = data === null || data === void 0 ? void 0 : data.percent_supersonic_speed) === null || _4 === void 0 ? void 0 : _4.toString()) !== null && _5 !== void 0 ? _5 : "0");
        output.percent_ground = Number.parseFloat((_7 = (_6 = data === null || data === void 0 ? void 0 : data.percent_ground) === null || _6 === void 0 ? void 0 : _6.toString()) !== null && _7 !== void 0 ? _7 : "0");
        output.percent_low_air = Number.parseFloat((_9 = (_8 = data === null || data === void 0 ? void 0 : data.percent_low_air) === null || _8 === void 0 ? void 0 : _8.toString()) !== null && _9 !== void 0 ? _9 : "0");
        output.percent_high_air = Number.parseFloat((_11 = (_10 = data === null || data === void 0 ? void 0 : data.percent_high_air) === null || _10 === void 0 ? void 0 : _10.toString()) !== null && _11 !== void 0 ? _11 : "0");
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player Stats Movement Factory");
    }
}
function BallchasingApiPlayerStatsPositioningFactory(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0, _1, _2, _3, _4, _5, _6, _7, _8, _9, _10, _11, _12, _13, _14, _15, _16, _17, _18, _19, _20, _21, _22, _23, _24, _25, _26, _27, _28, _29, _30, _31;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    output.avg_distance_to_ball = Number.parseInt((_b = (_a = data === null || data === void 0 ? void 0 : data.avg_distance_to_ball) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : "0");
    output.avg_distance_to_ball_possession = Number.parseInt((_d = (_c = data === null || data === void 0 ? void 0 : data.avg_distance_to_ball_possession) === null || _c === void 0 ? void 0 : _c.toString()) !== null && _d !== void 0 ? _d : "0");
    output.avg_distance_to_ball_no_possession = Number.parseInt((_f = (_e = data === null || data === void 0 ? void 0 : data.avg_distance_to_ball_no_possession) === null || _e === void 0 ? void 0 : _e.toString()) !== null && _f !== void 0 ? _f : "0");
    output.avg_distance_to_mates = Number.parseInt((_h = (_g = data === null || data === void 0 ? void 0 : data.avg_distance_to_mates) === null || _g === void 0 ? void 0 : _g.toString()) !== null && _h !== void 0 ? _h : "0");
    output.time_defensive_third = Number.parseFloat((_k = (_j = data === null || data === void 0 ? void 0 : data.time_defensive_third) === null || _j === void 0 ? void 0 : _j.toString()) !== null && _k !== void 0 ? _k : "0");
    output.time_neutral_third = Number.parseFloat((_m = (_l = data === null || data === void 0 ? void 0 : data.time_neutral_third) === null || _l === void 0 ? void 0 : _l.toString()) !== null && _m !== void 0 ? _m : "0");
    output.time_offensive_third = Number.parseFloat((_p = (_o = data === null || data === void 0 ? void 0 : data.time_offensive_third) === null || _o === void 0 ? void 0 : _o.toString()) !== null && _p !== void 0 ? _p : "0");
    output.time_defensive_half = Number.parseFloat((_r = (_q = data === null || data === void 0 ? void 0 : data.time_defensive_half) === null || _q === void 0 ? void 0 : _q.toString()) !== null && _r !== void 0 ? _r : "0");
    output.time_offensive_half = Number.parseFloat((_t = (_s = data === null || data === void 0 ? void 0 : data.time_offensive_half) === null || _s === void 0 ? void 0 : _s.toString()) !== null && _t !== void 0 ? _t : "0");
    output.time_behind_ball = Number.parseFloat((_v = (_u = data === null || data === void 0 ? void 0 : data.time_behind_ball) === null || _u === void 0 ? void 0 : _u.toString()) !== null && _v !== void 0 ? _v : "0");
    output.time_infront_ball = Number.parseFloat((_x = (_w = data === null || data === void 0 ? void 0 : data.time_infront_ball) === null || _w === void 0 ? void 0 : _w.toString()) !== null && _x !== void 0 ? _x : "0");
    output.time_most_back = (_0 = Number.parseFloat((_z = (_y = data === null || data === void 0 ? void 0 : data.time_most_back) === null || _y === void 0 ? void 0 : _y.toString()) !== null && _z !== void 0 ? _z : "0")) !== null && _0 !== void 0 ? _0 : "0";
    output.time_most_forward = (_3 = Number.parseFloat((_2 = (_1 = data === null || data === void 0 ? void 0 : data.time_most_forward) === null || _1 === void 0 ? void 0 : _1.toString()) !== null && _2 !== void 0 ? _2 : "0")) !== null && _3 !== void 0 ? _3 : "0";
    output.goals_against_while_last_defender = Number.parseInt((_5 = (_4 = data === null || data === void 0 ? void 0 : data.goals_against_while_last_defender) === null || _4 === void 0 ? void 0 : _4.toString()) !== null && _5 !== void 0 ? _5 : "0");
    output.time_closest_to_ball = Number.parseFloat((_7 = (_6 = data === null || data === void 0 ? void 0 : data.time_closest_to_ball) === null || _6 === void 0 ? void 0 : _6.toString()) !== null && _7 !== void 0 ? _7 : "0");
    output.time_farthest_from_ball = Number.parseFloat((_9 = (_8 = data === null || data === void 0 ? void 0 : data.time_farthest_from_ball) === null || _8 === void 0 ? void 0 : _8.toString()) !== null && _9 !== void 0 ? _9 : "0");
    output.percent_defensive_third = Number.parseFloat((_11 = (_10 = data === null || data === void 0 ? void 0 : data.percent_defensive_third) === null || _10 === void 0 ? void 0 : _10.toString()) !== null && _11 !== void 0 ? _11 : "0");
    output.percent_offensive_third = Number.parseFloat((_13 = (_12 = data === null || data === void 0 ? void 0 : data.percent_offensive_third) === null || _12 === void 0 ? void 0 : _12.toString()) !== null && _13 !== void 0 ? _13 : "0");
    output.percent_neutral_third = Number.parseFloat((_15 = (_14 = data === null || data === void 0 ? void 0 : data.percent_neutral_third) === null || _14 === void 0 ? void 0 : _14.toString()) !== null && _15 !== void 0 ? _15 : "0");
    output.percent_defensive_half = Number.parseFloat((_17 = (_16 = data === null || data === void 0 ? void 0 : data.percent_defensive_half) === null || _16 === void 0 ? void 0 : _16.toString()) !== null && _17 !== void 0 ? _17 : "0");
    output.percent_offensive_half = Number.parseFloat((_19 = (_18 = data === null || data === void 0 ? void 0 : data.percent_offensive_half) === null || _18 === void 0 ? void 0 : _18.toString()) !== null && _19 !== void 0 ? _19 : "0");
    output.percent_behind_ball = Number.parseFloat((_21 = (_20 = data === null || data === void 0 ? void 0 : data.percent_behind_ball) === null || _20 === void 0 ? void 0 : _20.toString()) !== null && _21 !== void 0 ? _21 : "0");
    output.percent_infront_ball = Number.parseFloat((_23 = (_22 = data === null || data === void 0 ? void 0 : data.percent_infront_ball) === null || _22 === void 0 ? void 0 : _22.toString()) !== null && _23 !== void 0 ? _23 : "0");
    output.percent_most_back = Number.parseFloat((_25 = (_24 = data === null || data === void 0 ? void 0 : data.percent_most_back) === null || _24 === void 0 ? void 0 : _24.toString()) !== null && _25 !== void 0 ? _25 : "0");
    output.percent_most_forward = Number.parseFloat((_27 = (_26 = data === null || data === void 0 ? void 0 : data.percent_most_forward) === null || _26 === void 0 ? void 0 : _26.toString()) !== null && _27 !== void 0 ? _27 : "0");
    output.percent_closest_to_ball = Number.parseFloat((_29 = (_28 = data === null || data === void 0 ? void 0 : data.percent_closest_to_ball) === null || _28 === void 0 ? void 0 : _28.toString()) !== null && _29 !== void 0 ? _29 : "0");
    output.percent_farthest_from_ball = Number.parseFloat((_31 = (_30 = data === null || data === void 0 ? void 0 : data.percent_farthest_from_ball) === null || _30 === void 0 ? void 0 : _30.toString()) !== null && _31 !== void 0 ? _31 : "0");
    return output;
}
function BallchasingApiPlayerStatsFactory(input) {
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("core")
        && data.hasOwnProperty("boost")
        && data.hasOwnProperty("movement")
        && data.hasOwnProperty("positioning")
        && data.hasOwnProperty("demo")) {
        output.core = BallchasingApiPlayerStatsCoreFactory(data.core);
        output.boost = BallchasingApiPlayerStatsBoostFactory(data.boost);
        output.movement = BallchasingApiPlayerStatsMovementFactory(data.movement);
        output.positioning = BallchasingApiPlayerStatsPositioningFactory(data.positioning);
        output.demo = BallchasingApiStatsDemoFactory(data.demo);
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player Stats Factory");
    }
}
function BallchasingApiPlayerFactory(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("start_time")
        && data.hasOwnProperty("end_time")
        // && data.hasOwnProperty("name")
        && data.hasOwnProperty("id")
        && data.hasOwnProperty("car_id")
        //&& data.hasOwnProperty("car_name")
        && data.hasOwnProperty("camera")
        && data.hasOwnProperty("steering_sensitivity")
        && data.hasOwnProperty("stats")) {
        output.start_time = Number.parseFloat((_b = (_a = data === null || data === void 0 ? void 0 : data.start_time) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : "0");
        output.end_time = Number.parseFloat((_d = (_c = data === null || data === void 0 ? void 0 : data.end_time) === null || _c === void 0 ? void 0 : _c.toString()) !== null && _d !== void 0 ? _d : "0");
        output.name = (_e = data.name) === null || _e === void 0 ? void 0 : _e.toString();
        output.id = BallchasingApiPlayerIdFactory(data.id);
        output.mvp = data.hasOwnProperty("mvp");
        output.car_id = Number.parseInt((_g = (_f = data === null || data === void 0 ? void 0 : data.car_id) === null || _f === void 0 ? void 0 : _f.toString()) !== null && _g !== void 0 ? _g : "0");
        output.car_name = (_h = data.car_name) === null || _h === void 0 ? void 0 : _h.toString();
        output.camera = BallchasingApiPlayerCameraFactory(data.camera);
        output.steering_sensitivity = Number.parseFloat((_k = (_j = data === null || data === void 0 ? void 0 : data.steering_sensitivity) === null || _j === void 0 ? void 0 : _j.toString()) !== null && _k !== void 0 ? _k : "0");
        output.stats = BallchasingApiPlayerStatsFactory(data.stats);
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player Factory");
    }
}
function BallchasingApiPlayerCameraFactory(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p;
    if (!input)
        throw new Error("Issue located in Ballchasing Api Player Camera Factory");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("fov")
        && data.hasOwnProperty("height")
        && data.hasOwnProperty("pitch")
        && data.hasOwnProperty("distance")
        && data.hasOwnProperty("stiffness")
        && data.hasOwnProperty("swivel_speed")
        && data.hasOwnProperty("transition_speed")) {
        output.fov = Number.parseInt((_b = (_a = data === null || data === void 0 ? void 0 : data.fov) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : "0");
        output.height = Number.parseInt((_d = (_c = data === null || data === void 0 ? void 0 : data.height) === null || _c === void 0 ? void 0 : _c.toString()) !== null && _d !== void 0 ? _d : "0");
        output.pitch = Number.parseInt((_f = (_e = data === null || data === void 0 ? void 0 : data.pitch) === null || _e === void 0 ? void 0 : _e.toString()) !== null && _f !== void 0 ? _f : "0");
        output.distance = Number.parseInt((_h = (_g = data === null || data === void 0 ? void 0 : data.distance) === null || _g === void 0 ? void 0 : _g.toString()) !== null && _h !== void 0 ? _h : "0");
        output.stiffness = Number.parseFloat((_k = (_j = data === null || data === void 0 ? void 0 : data.stiffness) === null || _j === void 0 ? void 0 : _j.toString()) !== null && _k !== void 0 ? _k : "0");
        output.swivel_speed = Number.parseInt((_m = (_l = data === null || data === void 0 ? void 0 : data.swivel_speed) === null || _l === void 0 ? void 0 : _l.toString()) !== null && _m !== void 0 ? _m : "0");
        output.transition_speed = Number.parseFloat((_p = (_o = data === null || data === void 0 ? void 0 : data.transition_speed) === null || _o === void 0 ? void 0 : _o.toString()) !== null && _p !== void 0 ? _p : "0");
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player Camera Factory");
    }
}
function BallchasingApiPlayerStatsCoreFactory(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("shots")
        && data.hasOwnProperty("shots_against")
        && data.hasOwnProperty("goals")
        && data.hasOwnProperty("goals_against")
        && data.hasOwnProperty("saves")
        && data.hasOwnProperty("assists")
        && data.hasOwnProperty("score")
        && data.hasOwnProperty("mvp")
        && data.hasOwnProperty("shooting_percentage")) {
        output.shots = Number.parseInt((_b = (_a = data === null || data === void 0 ? void 0 : data.shots) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : "0");
        output.shots_against = Number.parseInt((_d = (_c = data === null || data === void 0 ? void 0 : data.shots_against) === null || _c === void 0 ? void 0 : _c.toString()) !== null && _d !== void 0 ? _d : "0");
        output.goals = Number.parseInt((_f = (_e = data === null || data === void 0 ? void 0 : data.shots_against) === null || _e === void 0 ? void 0 : _e.toString()) !== null && _f !== void 0 ? _f : "0");
        output.goals_against = Number.parseInt((_h = (_g = data === null || data === void 0 ? void 0 : data.goals_against) === null || _g === void 0 ? void 0 : _g.toString()) !== null && _h !== void 0 ? _h : "0");
        output.saves = Number.parseInt((_k = (_j = data === null || data === void 0 ? void 0 : data.saves) === null || _j === void 0 ? void 0 : _j.toString()) !== null && _k !== void 0 ? _k : "0");
        output.assists = Number.parseInt((_m = (_l = data === null || data === void 0 ? void 0 : data.assists) === null || _l === void 0 ? void 0 : _l.toString()) !== null && _m !== void 0 ? _m : "0");
        output.score = Number.parseInt((_p = (_o = data === null || data === void 0 ? void 0 : data.score) === null || _o === void 0 ? void 0 : _o.toString()) !== null && _p !== void 0 ? _p : "0");
        output.mvp = data.mvp.toString().toLowerCase() === "true";
        output.shooting_percentage = Number.parseFloat((_r = (_q = data === null || data === void 0 ? void 0 : data.score) === null || _q === void 0 ? void 0 : _q.toString()) !== null && _r !== void 0 ? _r : "0");
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Player Stats Core Factory");
    }
}
/*
 * Team Stats
 */
function BallchasingApiTeamBallStatsFactory(input) {
    var _a, _b, _c, _d;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    output.possession_time = Number.parseFloat((_b = (_a = data === null || data === void 0 ? void 0 : data.possession_time) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : "0");
    output.time_in_side = Number.parseFloat((_d = (_c = data === null || data === void 0 ? void 0 : data.time_in_side) === null || _c === void 0 ? void 0 : _c.toString()) !== null && _d !== void 0 ? _d : "0");
    return output;
}
function BallchasingApiTeamCoreStatsFactory(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("shots")
        && data.hasOwnProperty("shots_against")
        && data.hasOwnProperty("goals")
        && data.hasOwnProperty("goals_against")
        && data.hasOwnProperty("saves")
        && data.hasOwnProperty("assists")
        && data.hasOwnProperty("score")
        && data.hasOwnProperty("shooting_percentage")) {
        output.shots = Number.parseInt((_b = (_a = data === null || data === void 0 ? void 0 : data.shots) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : "0");
        output.shots_against = Number.parseInt((_d = (_c = data === null || data === void 0 ? void 0 : data.shots_against) === null || _c === void 0 ? void 0 : _c.toString()) !== null && _d !== void 0 ? _d : "0");
        output.goals = Number.parseInt((_f = (_e = data === null || data === void 0 ? void 0 : data.goals) === null || _e === void 0 ? void 0 : _e.toString()) !== null && _f !== void 0 ? _f : "0");
        output.goals_against = Number.parseInt((_h = (_g = data === null || data === void 0 ? void 0 : data.goals_against) === null || _g === void 0 ? void 0 : _g.toString()) !== null && _h !== void 0 ? _h : "0");
        output.saves = Number.parseInt((_k = (_j = data === null || data === void 0 ? void 0 : data.saves) === null || _j === void 0 ? void 0 : _j.toString()) !== null && _k !== void 0 ? _k : "0");
        output.assists = Number.parseInt((_m = (_l = data === null || data === void 0 ? void 0 : data.assists) === null || _l === void 0 ? void 0 : _l.toString()) !== null && _m !== void 0 ? _m : "0");
        output.score = Number.parseInt((_p = (_o = data === null || data === void 0 ? void 0 : data.score) === null || _o === void 0 ? void 0 : _o.toString()) !== null && _p !== void 0 ? _p : "0");
        output.shooting_percentage = Number.parseInt((_r = (_q = data === null || data === void 0 ? void 0 : data.shooting_percentage) === null || _q === void 0 ? void 0 : _q.toString()) !== null && _r !== void 0 ? _r : "0");
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Core Stats Factory");
    }
}
function BallchasingApiTeamBoostStatsFactory(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0, _1, _2, _3, _4, _5, _6, _7, _8, _9, _10, _11, _12, _13, _14, _15, _16, _17;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("bpm")
        && data.hasOwnProperty("bcpm")
        && data.hasOwnProperty("avg_amount")
        && data.hasOwnProperty("amount_collected")
        && data.hasOwnProperty("amount_stolen")
        && data.hasOwnProperty("amount_collected_big")
        && data.hasOwnProperty("amount_stolen_big")
        && data.hasOwnProperty("amount_collected_small")
        && data.hasOwnProperty("amount_stolen_small")
        && data.hasOwnProperty("count_collected_big")
        && data.hasOwnProperty("count_stolen_big")
        && data.hasOwnProperty("count_collected_small")
        && data.hasOwnProperty("count_stolen_small")
        && data.hasOwnProperty("amount_overfill")
        && data.hasOwnProperty("amount_overfill_stolen")
        && data.hasOwnProperty("amount_used_while_supersonic")
        && data.hasOwnProperty("time_zero_boost")
        && data.hasOwnProperty("time_full_boost")
        && data.hasOwnProperty("time_boost_0_25")
        && data.hasOwnProperty("time_boost_25_50")
        && data.hasOwnProperty("time_boost_50_75")
        && data.hasOwnProperty("time_boost_75_100")) {
        output.bpm = Number.parseInt((_b = (_a = data === null || data === void 0 ? void 0 : data.bpm) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : "0");
        output.bcpm = Number.parseFloat((_d = (_c = data === null || data === void 0 ? void 0 : data.bcpm) === null || _c === void 0 ? void 0 : _c.toString()) !== null && _d !== void 0 ? _d : "0");
        output.avg_amount = Number.parseFloat((_f = (_e = data === null || data === void 0 ? void 0 : data.avg_amount) === null || _e === void 0 ? void 0 : _e.toString()) !== null && _f !== void 0 ? _f : "0");
        output.amount_collected = Number.parseInt((_h = (_g = data === null || data === void 0 ? void 0 : data.amount_collected) === null || _g === void 0 ? void 0 : _g.toString()) !== null && _h !== void 0 ? _h : "0");
        output.amount_stolen = Number.parseInt((_k = (_j = data === null || data === void 0 ? void 0 : data.amount_stolen) === null || _j === void 0 ? void 0 : _j.toString()) !== null && _k !== void 0 ? _k : "0");
        output.amount_collected_big = Number.parseInt((_m = (_l = data === null || data === void 0 ? void 0 : data.amount_collected_big) === null || _l === void 0 ? void 0 : _l.toString()) !== null && _m !== void 0 ? _m : "0");
        output.amount_collected_small = Number.parseInt((_p = (_o = data === null || data === void 0 ? void 0 : data.amount_collected_small) === null || _o === void 0 ? void 0 : _o.toString()) !== null && _p !== void 0 ? _p : "0");
        output.amount_stolen_small = Number.parseInt((_r = (_q = data === null || data === void 0 ? void 0 : data.amount_stolen_small) === null || _q === void 0 ? void 0 : _q.toString()) !== null && _r !== void 0 ? _r : "0");
        output.count_collected_big = Number.parseInt((_t = (_s = data === null || data === void 0 ? void 0 : data.count_collected_big) === null || _s === void 0 ? void 0 : _s.toString()) !== null && _t !== void 0 ? _t : "0");
        output.count_stolen_big = Number.parseInt((_v = (_u = data === null || data === void 0 ? void 0 : data.count_stolen_big) === null || _u === void 0 ? void 0 : _u.toString()) !== null && _v !== void 0 ? _v : "0");
        output.count_collected_small = Number.parseInt((_x = (_w = data === null || data === void 0 ? void 0 : data.count_collected_small) === null || _w === void 0 ? void 0 : _w.toString()) !== null && _x !== void 0 ? _x : "0");
        output.count_stolen_small = Number.parseInt((_z = (_y = data === null || data === void 0 ? void 0 : data.count_stolen_small) === null || _y === void 0 ? void 0 : _y.toString()) !== null && _z !== void 0 ? _z : "0");
        output.amount_overfill = Number.parseInt((_1 = (_0 = data === null || data === void 0 ? void 0 : data.amount_overfill) === null || _0 === void 0 ? void 0 : _0.toString()) !== null && _1 !== void 0 ? _1 : "0");
        output.amount_overfill_stolen = Number.parseInt((_3 = (_2 = data === null || data === void 0 ? void 0 : data.amount_overfill_stolen) === null || _2 === void 0 ? void 0 : _2.toString()) !== null && _3 !== void 0 ? _3 : "0");
        output.amount_used_while_supersonic = Number.parseInt((_5 = (_4 = data === null || data === void 0 ? void 0 : data.amount_used_while_supersonic) === null || _4 === void 0 ? void 0 : _4.toString()) !== null && _5 !== void 0 ? _5 : "0");
        output.time_zero_boost = Number.parseFloat((_7 = (_6 = data === null || data === void 0 ? void 0 : data.time_zero_boost) === null || _6 === void 0 ? void 0 : _6.toString()) !== null && _7 !== void 0 ? _7 : "0");
        output.time_full_boost = Number.parseFloat((_9 = (_8 = data === null || data === void 0 ? void 0 : data.time_full_boost) === null || _8 === void 0 ? void 0 : _8.toString()) !== null && _9 !== void 0 ? _9 : "0");
        output.time_boost_0_25 = Number.parseFloat((_11 = (_10 = data === null || data === void 0 ? void 0 : data.time_boost_0_25) === null || _10 === void 0 ? void 0 : _10.toString()) !== null && _11 !== void 0 ? _11 : "0");
        output.time_boost_25_50 = Number.parseFloat((_13 = (_12 = data === null || data === void 0 ? void 0 : data.time_boost_25_50) === null || _12 === void 0 ? void 0 : _12.toString()) !== null && _13 !== void 0 ? _13 : "0");
        output.time_boost_50_75 = Number.parseFloat((_15 = (_14 = data === null || data === void 0 ? void 0 : data.time_boost_50_75) === null || _14 === void 0 ? void 0 : _14.toString()) !== null && _15 !== void 0 ? _15 : "0");
        output.time_boost_75_100 = Number.parseFloat((_17 = (_16 = data === null || data === void 0 ? void 0 : data.time_boost_75_100) === null || _16 === void 0 ? void 0 : _16.toString()) !== null && _17 !== void 0 ? _17 : "0");
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Boost Stats Factory");
    }
}
function BallchasingApiTeamMovementStatsFactory(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("total_distance")
        && data.hasOwnProperty("time_supersonic_speed")
        && data.hasOwnProperty("time_boost_speed")
        && data.hasOwnProperty("time_slow_speed")
        && data.hasOwnProperty("time_ground")
        && data.hasOwnProperty("time_low_air")
        && data.hasOwnProperty("time_high_air")
        && data.hasOwnProperty("time_powerslide")
        && data.hasOwnProperty("count_powerslide")) {
        output.total_distance = Number.parseInt((_b = (_a = data === null || data === void 0 ? void 0 : data.total_distance) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : "0");
        output.time_supersonic_speed = Number.parseFloat((_d = (_c = data === null || data === void 0 ? void 0 : data.time_supersonic_speed) === null || _c === void 0 ? void 0 : _c.toString()) !== null && _d !== void 0 ? _d : "0");
        output.time_boost_speed = Number.parseFloat((_f = (_e = data === null || data === void 0 ? void 0 : data.time_boost_speed) === null || _e === void 0 ? void 0 : _e.toString()) !== null && _f !== void 0 ? _f : "0");
        output.time_slow_speed = Number.parseFloat((_h = (_g = data === null || data === void 0 ? void 0 : data.time_slow_speed) === null || _g === void 0 ? void 0 : _g.toString()) !== null && _h !== void 0 ? _h : "0");
        output.time_ground = Number.parseFloat((_k = (_j = data === null || data === void 0 ? void 0 : data.time_ground) === null || _j === void 0 ? void 0 : _j.toString()) !== null && _k !== void 0 ? _k : "0");
        output.time_low_air = Number.parseFloat((_m = (_l = data === null || data === void 0 ? void 0 : data.time_low_air) === null || _l === void 0 ? void 0 : _l.toString()) !== null && _m !== void 0 ? _m : "0");
        output.time_high_air = Number.parseFloat((_p = (_o = data === null || data === void 0 ? void 0 : data.time_high_air) === null || _o === void 0 ? void 0 : _o.toString()) !== null && _p !== void 0 ? _p : "0");
        output.time_powerslide = Number.parseFloat((_r = (_q = data === null || data === void 0 ? void 0 : data.time_powerslide) === null || _q === void 0 ? void 0 : _q.toString()) !== null && _r !== void 0 ? _r : "0");
        output.count_powerslide = Number.parseInt((_t = (_s = data === null || data === void 0 ? void 0 : data.count_powerslide) === null || _s === void 0 ? void 0 : _s.toString()) !== null && _t !== void 0 ? _t : "0");
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Movement Stats Factory");
    }
}
function BallchasingApiTeamPositionStatsFactory(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("time_defensive_third")
        && data.hasOwnProperty("time_neutral_third")
        && data.hasOwnProperty("time_offensive_third")
        && data.hasOwnProperty("time_defensive_half")
        && data.hasOwnProperty("time_offensive_half")
        && data.hasOwnProperty("time_behind_ball")
        && data.hasOwnProperty("time_infront_ball")) {
        output.time_defensive_third = Number.parseFloat((_b = (_a = data === null || data === void 0 ? void 0 : data.time_defensive_third) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : "0");
        output.time_neutral_third = Number.parseFloat((_d = (_c = data === null || data === void 0 ? void 0 : data.time_neutral_third) === null || _c === void 0 ? void 0 : _c.toString()) !== null && _d !== void 0 ? _d : "0");
        output.time_offensive_third = Number.parseFloat((_f = (_e = data === null || data === void 0 ? void 0 : data.time_offensive_third) === null || _e === void 0 ? void 0 : _e.toString()) !== null && _f !== void 0 ? _f : "0");
        output.time_defensive_half = Number.parseFloat((_h = (_g = data === null || data === void 0 ? void 0 : data.time_defensive_half) === null || _g === void 0 ? void 0 : _g.toString()) !== null && _h !== void 0 ? _h : "0");
        output.time_offensive_half = Number.parseFloat((_k = (_j = data === null || data === void 0 ? void 0 : data.time_offensive_half) === null || _j === void 0 ? void 0 : _j.toString()) !== null && _k !== void 0 ? _k : "0");
        output.time_behind_ball = Number.parseFloat((_m = (_l = data === null || data === void 0 ? void 0 : data.time_behind_ball) === null || _l === void 0 ? void 0 : _l.toString()) !== null && _m !== void 0 ? _m : "0");
        output.time_infront_ball = Number.parseFloat((_p = (_o = data === null || data === void 0 ? void 0 : data.time_infront_ball) === null || _o === void 0 ? void 0 : _o.toString()) !== null && _p !== void 0 ? _p : "0");
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Position Stats Factory");
    }
}
function BallchasingApiTeamStatsFactory(input) {
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("ball")
        && data.hasOwnProperty("core")
        && data.hasOwnProperty("boost")
        && data.hasOwnProperty("movement")
        && data.hasOwnProperty("positioning")
        && data.hasOwnProperty("demo")) {
        output.ball = BallchasingApiTeamBallStatsFactory(data.ball);
        output.core = BallchasingApiTeamCoreStatsFactory(data.core);
        output.boost = BallchasingApiTeamBoostStatsFactory(data.boost);
        output.movement = BallchasingApiTeamMovementStatsFactory(data.movement);
        output.positioning = BallchasingApiTeamPositionStatsFactory(data.positioning);
        output.demo = BallchasingApiStatsDemoFactory(data.demo);
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Stats Factory");
    }
}
function BallchasingApiTeamFactory(input) {
    var _a, _b;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("color")
        && data.hasOwnProperty("players")
        && Array.isArray(data.players)
        && data.hasOwnProperty("stats")) {
        output.color = data.color.toString();
        output.name = (_b = (_a = data.name) === null || _a === void 0 ? void 0 : _a.toString()) !== null && _b !== void 0 ? _b : data.color.toString();
        output.players = data.players.map(BallchasingApiPlayerFactory);
        output.stats = BallchasingApiTeamStatsFactory(data.stats);
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Factory");
    }
}
/*
 * Metadata Objects
 */
function BallchasingApiUploaderFactory(input) {
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("steam_id")
        && data.hasOwnProperty("name")
        && data.hasOwnProperty("profile_url")
        && data.hasOwnProperty("avatar")) {
        output.steam_id = data.steam_id.toString();
        output.name = data.name.toString();
        output.profile_url = data.profile_url.toString();
        output.avatar = data.avatar.toString();
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Uploader Factory");
    }
}
function BallchasingApiGroupFactory(input) {
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("id")
        && data.hasOwnProperty("name")
        && data.hasOwnProperty("link")) {
        output.id = data.id.toString();
        output.name = data.name.toString();
        output.link = data.link.toString();
        return output;
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Team Group Factory");
    }
}
function BallchasingApiResponseFactory(input) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m;
    if (!input)
        throw new Error("Invalid input!");
    const data = Object.assign(input);
    const output = {};
    if (data.hasOwnProperty("id")
        && data.hasOwnProperty("link")
        && data.hasOwnProperty("created")
        && data.hasOwnProperty("uploader")
        && data.hasOwnProperty("status")
        && data.hasOwnProperty("match_guid")
        && data.hasOwnProperty("title")
        //&& data.hasOwnProperty("recorder")
        // && data.hasOwnProperty("map_code")
        // && data.hasOwnProperty("map_name")
        && data.hasOwnProperty("match_type")
        && data.hasOwnProperty("team_size")
        //&& data.hasOwnProperty("playlist_id")
        //&& data.hasOwnProperty("playlist_name")
        && data.hasOwnProperty("duration")
        // && data.hasOwnProperty("overtime")
        && data.hasOwnProperty("season")
        && data.hasOwnProperty("date")
        && data.hasOwnProperty("visibility")
        && data.hasOwnProperty("blue")
        && data.hasOwnProperty("orange")) {
        output.id = data.id.toString();
        output.link = data.link.toString();
        output.created = Date.parse(data.created.toString());
        output.uploader = BallchasingApiUploaderFactory(data.uploader);
        output.status = data.status.toString();
        output.match_guid = data.match_guid.toString();
        output.title = data.title.toString();
        output.recorder = (_a = data.recorder) === null || _a === void 0 ? void 0 : _a.toString();
        output.map_code = (_b = data.map_code) === null || _b === void 0 ? void 0 : _b.toString();
        output.map_name = (_c = data.map_name) === null || _c === void 0 ? void 0 : _c.toString();
        output.match_type = data.match_type.toString();
        output.team_size = Number.parseInt((_e = (_d = data === null || data === void 0 ? void 0 : data.team_size) === null || _d === void 0 ? void 0 : _d.toString()) !== null && _e !== void 0 ? _e : "0");
        output.playlist_id = (_f = data.playlist_id) === null || _f === void 0 ? void 0 : _f.toString();
        output.playlist_name = (_g = data.playlist_name) === null || _g === void 0 ? void 0 : _g.toString();
        output.duration = Number.parseInt((_j = (_h = data === null || data === void 0 ? void 0 : data.duration) === null || _h === void 0 ? void 0 : _h.toString()) !== null && _j !== void 0 ? _j : "0");
        output.overtime = ((_k = data.overtime) === null || _k === void 0 ? void 0 : _k.toString().toLowerCase()) === "true";
        if (output.overtime) {
            output.overtime_seconds = Number.parseInt(data.overtime_seconds);
        }
        else {
            output.overtime_seconds = 0;
        }
        output.season = Number.parseInt((_m = (_l = data === null || data === void 0 ? void 0 : data.season) === null || _l === void 0 ? void 0 : _l.toString()) !== null && _m !== void 0 ? _m : "0");
        output.date = new Date(data.date.toString());
        output.visibility = data.visibility.toString();
        if (data.hasOwnProperty("groups")
            && Array.isArray(data.groups)) {
            output.groups = data.groups.map(BallchasingApiGroupFactory);
        }
        output.blue = BallchasingApiTeamFactory(data.blue);
        output.orange = BallchasingApiTeamFactory(data.orange);
    }
    else {
        console.debug(Object.keys(data));
        throw new Error("Issue located in Ballchasing Api Response Factory");
    }
    return data;
}
exports.BallchasingApiResponseFactory = BallchasingApiResponseFactory;
