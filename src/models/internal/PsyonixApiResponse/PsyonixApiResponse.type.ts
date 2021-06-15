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

export function PsyonixApiPlayerSkillsFactory(data: Record<string, unknown>): PsyonixApiPlayerSkills {
    if (
        !data.hasOwnProperty("playlist") ||
        !data.hasOwnProperty("tier") ||
        !data.hasOwnProperty("division") ||
        !data.hasOwnProperty("skill") ||
        !data.hasOwnProperty("matches_played") ||
        !data.hasOwnProperty("win_streak") ||
        !data.hasOwnProperty("sigma") ||
        !data.hasOwnProperty("mu")
    ) {
        throw new Error("Found malformed player_skill.");
    } else {
        // PlayerSkill Interface contract is now enforcable.
        return new PsyonixApiPlayerSkills(data as unknown as PlayerSkill);
    }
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

export function PsyonixApiUserFactory(data: Record<string, unknown>): PsyonixApiUser {
    if (
        !data.hasOwnProperty("user_name") ||
        !data.hasOwnProperty("player_skills") ||
        !Array.isArray(data.player_skills)
    ) {
        throw new Error("Found malformed user.");
    }

    const userName: string = (data.user_name as any).toString();
    const playlists: Array<PsyonixApiPlayerSkills> = data.player_skills
        .filter((p: any) => p.playlist ?? 0 !== 0)
        .map(PsyonixApiPlayerSkillsFactory);
    const userId: string = (data.user_id as any)?.toString();
    return new PsyonixApiUser(userName, playlists, userId);
}

export class PsyonixApiResponse {
    constructor(platform: Platform, status: number, users: Array<PsyonixApiUser>) {
        this.platform = platform;
        this.status = status;
        this.users = users;
    }

    platform: Platform;
    status: number;
    users: Array<PsyonixApiUser>;
}

export function PsyonixApiResponseFactory(
    platform: Platform,
    status: number,
    users: Array<PsyonixApiUser>
): PsyonixApiResponse {
    return new PsyonixApiResponse(platform, status, users);
}
