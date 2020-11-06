import IORedis, {Redis} from "ioredis";

let redis: Redis;
export function getRedis(): Redis {
    if(redis) return redis;
    redis = new IORedis({
        port: 6379,
        host: process.env.DOCKER ? "redis" : "localhost"
    })
    return redis;
}