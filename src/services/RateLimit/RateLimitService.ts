import {inject, injectable} from "inversify";
import {Redis} from "ioredis";
import {TYPES} from "../types";


interface RateLimitResponse {
    success: boolean;
    /**
     * In Seconds
     */
    secondsLeft?: number;
}

export interface IRateLimitService {
    /**
     * Apply rate limiting to a command to set a minimum timeout for a single user running a command
     * @param userId DiscordId for command author
     * @param commandId Some unique string identifying the command
     * @param timeout How long a user must wait between commands in seconds
     */
    limit(userId: string, commandId: string, timeout: number): Promise<RateLimitResponse>
}

@injectable()
export class RateLimitService implements IRateLimitService {
    @inject(TYPES.Redis) redis: Redis;

    private getCommandKey(userId: string, commandId: string): string {
        return `RateLimit:${userId}:${commandId}`;
    }

    async limit(userId: string, commandId: string, timeout: number): Promise<RateLimitResponse> {
        const now = new Date();
        const key = this.getCommandKey(userId, commandId);
        const then = await this.redis.get(key);
        // If a value exists in redis already
        if(then) {
            const expiry = Number.parseInt(then);
            // If now is before the expiry time
            if(now.getTime() < expiry) {
                // Fail
                return {
                    success: false,
                    secondsLeft: (expiry - now.getTime()) / 1000
                };
            } else {
                // Remove key to prevent double checking later
                await this.redis.del(key);
            }
        }
        // Update the key
        await this.redis.set(key, now.getTime() + (timeout * 1000), "ex", (timeout * 1000));
        return {
            success: true
        };
    }
}