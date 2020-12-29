import { Platform } from "../../db/Enums/Platform";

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

export class PsyonixApiPlayerSkills {
    constructor({ playlist, tier, division, skill, matches_played, win_streak, sigma, mu }: PlayerSkill) {
        this.playlist = playlist;
        this.tier = tier;
        this.division = division;
        this.skill = skill;
        this.matchesPlayed = matches_played;
        this.winStreak = win_streak;
        this.sigma = sigma;
        this.mu = mu;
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

function PsyonixApiPlayerSkillsFactory(data: any): PsyonixApiPlayerSkills {
    if (!data.hasOwnProperty("playlist") ||
        !data.hasOwnProperty("tier") ||
        !data.hasOwnProperty("division") ||
        !data.hasOwnProperty("skill") ||
        !data.hasOwnProperty("matches_played") ||
        !data.hasOwnProperty("win_streak") ||
        !data.hasOwnProperty("sigma") ||
        !data.hasOwnProperty("mu")
    ) {
        throw new Error("Found malformed player_skill.");
    }

    // PlayerSkill Interface contract is now enforcable. 
    return new PsyonixApiPlayerSkills(data as PlayerSkill);
}

export class PsyonixApiUser {
    constructor(userName: string, playlists: Array<PsyonixApiPlayerSkills>, userId?: string) {
        this.userName = userName;
        this.playlists = playlists;
        this.userId = userId;
    }

    userId?: string;
    userName: string;
    playlists: Array<PsyonixApiPlayerSkills>;
}

function PsyonixApiUserFactory(data: any): PsyonixApiUser {
    if (!data.hasOwnProperty("user_name") ||
        !data.hasOwnProperty("player_skills") ||
        !Array.isArray(data.player_skills)) {
        throw new Error("Found malformed user.");
    }

    let userId: string, userName: string, playlists: Array<PsyonixApiPlayerSkills>;
    userName = data.user_name;
    playlists = data.player_skills.filter((p: any) => p.playlist ?? 0 !== 0).map(PsyonixApiPlayerSkillsFactory);
    userId = data.user_id;

    return new PsyonixApiUser(userName, playlists, userId);
}

// TODO: Soviet I know you said that we need to keep logic out of constructors
// That is why I need to speak with you again about my implementation here,
// because I kinda wrote the Job into a corner while creating the Service.
/**
 * Users is populated only on a 200 code response.
 * Otherwise, it is undefined.
 */
export class PsyonixApiResponse {
    constructor(platform: Platform, response: any) {
        this.platform = platform;
        this.status = response.status
        if (this.status === 200) {
            this.users = response.body.map(PsyonixApiUserFactory);
        }
    }

    platform: Platform;
    status: number;
    users?: Array<PsyonixApiUser>;
}

export function PsyonixApiResponseFactory(platform: Platform, response: any): PsyonixApiResponse {
    return new PsyonixApiResponse(platform, response);
}