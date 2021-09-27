"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PsyonixApiResponseFactory = exports.PsyonixApiResponse = exports.PsyonixApiUserFactory = exports.PsyonixApiUser = exports.PsyonixApiPlayerSkillsFactory = exports.PsyonixApiPlayerSkills = void 0;
class PsyonixApiPlayerSkills {
    constructor({ playlist, tier, division, skill, matches_played, win_streak, sigma, mu }) {
        this.playlist = playlist;
        this.tier = tier;
        this.division = division;
        this.skill = skill;
        this.matchesPlayed = matches_played;
        this.winStreak = win_streak;
        this.sigma = sigma;
        this.mu = mu;
    }
}
exports.PsyonixApiPlayerSkills = PsyonixApiPlayerSkills;
function PsyonixApiPlayerSkillsFactory(data) {
    if (!data.hasOwnProperty("playlist") ||
        !data.hasOwnProperty("tier") ||
        !data.hasOwnProperty("division") ||
        !data.hasOwnProperty("skill") ||
        !data.hasOwnProperty("matches_played") ||
        !data.hasOwnProperty("win_streak") ||
        !data.hasOwnProperty("sigma") ||
        !data.hasOwnProperty("mu")) {
        throw new Error("Found malformed player_skill.");
    }
    else {
        // PlayerSkill Interface contract is now enforcable. 
        return new PsyonixApiPlayerSkills(data);
    }
}
exports.PsyonixApiPlayerSkillsFactory = PsyonixApiPlayerSkillsFactory;
class PsyonixApiUser {
    constructor(userName, playlists, userId) {
        this.userName = userName;
        this.playlists = playlists;
        this.userId = userId;
    }
}
exports.PsyonixApiUser = PsyonixApiUser;
function PsyonixApiUserFactory(data) {
    var _a;
    if (!data.hasOwnProperty("user_name") ||
        !data.hasOwnProperty("player_skills") ||
        !Array.isArray(data.player_skills)) {
        throw new Error("Found malformed user.");
    }
    const userName = data.user_name.toString();
    const playlists = data.player_skills.filter((p) => { var _a; return (_a = p.playlist) !== null && _a !== void 0 ? _a : 0 !== 0; }).map(PsyonixApiPlayerSkillsFactory);
    const userId = (_a = data.user_id) === null || _a === void 0 ? void 0 : _a.toString();
    return new PsyonixApiUser(userName, playlists, userId);
}
exports.PsyonixApiUserFactory = PsyonixApiUserFactory;
class PsyonixApiResponse {
    constructor(platform, status, users) {
        this.platform = platform;
        this.status = status;
        this.users = users;
    }
}
exports.PsyonixApiResponse = PsyonixApiResponse;
function PsyonixApiResponseFactory(platform, status, users) {
    return new PsyonixApiResponse(platform, status, users);
}
exports.PsyonixApiResponseFactory = PsyonixApiResponseFactory;
