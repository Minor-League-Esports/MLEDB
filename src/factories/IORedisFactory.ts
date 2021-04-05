import IORedis, {Redis} from "ioredis";

let redis: Redis;

export function getRedis(): Redis {
    if (redis) return redis;
    const host = process.env["REDIS_HOST"] ? process.env["REDIS_HOST"] : "redis";
    const port = process.env["REDIS_PORT"] ? parseInt(process.env["REDIS_PORT"]) : 6379;
    console.log(`Connecting to redis on ${host}:${port}`);
    redis = new IORedis({
        port,
        host,
        password: process.env["REDIS_PASSWORD"] ?? "",
        keepAlive: 300,
        connectTimeout: 0

    });
    return redis;
}