import IORedis, {Redis} from "ioredis";
import * as config from "config";

let redis: Redis;

export function getRedis(): Redis {
    if (redis) return redis;
    const host = config.get("redis.host") ? config.get("redis.host") : "redis";
    const port = config.get("redis.port") ? parseInt(config.get("redis.port")) : 6379;
    redis = new IORedis({
        port,
        host,
        password: config.get("redis.password") ?? "",
        keepAlive: 300,
        connectTimeout: 0

    });
    return redis;
}