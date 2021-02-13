import IORedis, {Redis} from "ioredis";

let redis: Redis;

export function getRedis(): Redis {
    if (redis) return redis;
    const host = process.env["REDIS_HOST"] ? process.env["REDIS_HOST"] : "redis";
    console.log("Connecting to redis on " + host);
    redis = new IORedis({
        port: 6379,
        host,
        password: process.env["REDIS_PASSWORD"] ?? ""
    });
    return redis;
}