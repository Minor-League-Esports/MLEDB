import IORedis, {Redis} from "ioredis";
import config from "config";

let redis: Redis;

export function getRedis(): Redis {
    if (redis) return redis;
    const host: string = config.has("redis.host") ? config.get("redis.host") : "redis";
    const port: number = config.has("redis.port") ? parseInt(config.get("redis.port")) : 6379;
    const password: string = config.has("redis.password") ? config.get("redis.password") : "";
    redis = new IORedis({
        port,
        host,
        password,
        keepAlive: 300,
        connectTimeout: 0

    });
    return redis;
}