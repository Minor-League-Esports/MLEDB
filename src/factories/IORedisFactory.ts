import IORedis, {Redis} from "ioredis";

let redis: Redis;

export function getRedis(): Redis {
    if (redis) return redis;
    redis = new IORedis({
        port: 6379,
        host: process.env["NODE_ENV"] === "production" ? "srv-captain--redis" : "redis",
        password: process.env["REDIS_PASSWORD"] ?? ""
    });
    return redis;
}