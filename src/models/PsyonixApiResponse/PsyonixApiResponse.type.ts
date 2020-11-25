import * as fetch from "node-fetch";
import { Platform } from "../Enums/Platform";

interface PlayerSkill {
    playlist: number;
    tier: number;
    division: number;
    skill: number;
    matches_played: number;
    win_streak: number;
    sigma: number;
    mu: number;
}

interface User {
    user_id: string;
    user_name: string;
    player_skills: Array<PlayerSkill>
}

export class PsyonixApiPlayerSkills {
    constructor(playerSkill: PlayerSkill) {
        this.playlist = playerSkill.playlist;
        this.tier = playerSkill.tier;
        this.division = playerSkill.division;
        this.skill = playerSkill.skill;
        this.matchesPlayed = playerSkill.matches_played;
        this.winStreak = playerSkill.win_streak;
        this.sigma = playerSkill.sigma;
        this.mu = playerSkill.mu;
    }

    playlist: number;
    tier: number;
    division: number;
    skill: number;
    matchesPlayed: number;
    winStreak: number;
    sigma: number;
    mu: number;
}

export class PsyonixApiUser {
    constructor(user: User) {
        this.userId = user.user_id;
        this.userName = user.user_name;
        this.playlists = [];

        for (let playerSkill of user.player_skills) {
            this.playlists.push(new PsyonixApiPlayerSkills(playerSkill));
        }
    }

    userId: string;
    userName: string;
    playlists: Array<PsyonixApiPlayerSkills>;
}

export class PsyonixApiResponse {
    constructor(platform: Platform, response: fetch.Response) {
        this.platform = platform;
        this.rawResponse = response;
        this.users = [];
    }

    /**
     * Parses the rawResponse into usable data.
     * Must be called separately due to async being required.
     */
    init = async () => {
        const json = await this.rawResponse.json();
        if (Array.isArray(json)) {
            for (let user of json) {
                this.users.push(new PsyonixApiUser(user));
            }
        }
        return Promise.resolve();
    }

    platform: Platform;
    rawResponse: fetch.Response;
    users: Array<PsyonixApiUser>;
}