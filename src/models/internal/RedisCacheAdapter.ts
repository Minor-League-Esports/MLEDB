import {Redis} from "ioredis";
import {CacheAdapter} from "@mikro-orm/core";
import {getRedis} from "../../factories/IORedisFactory";

export class RedisCacheAdapter implements CacheAdapter {
    redis: Redis;

    constructor() {
        // We cannot use dependency injection yet
        this.redis = getRedis();
        // noinspection JSIgnoredPromiseFromCall
        this.clear();
        console.log(this.redis.status);
        console.log("RedisCacheAdapter is alive!");
    }

    async get(name: string): Promise<any> {
        console.log(`RedisCacheAdapter is getting ormCache:${name}`);
        const result = await this.redis.get(`ormCache:${name}`);
        if(!result) return false;
        console.log(JSON.stringify(result));
        return result;
    }

    async set(name: string, data: unknown, origin: string): Promise<void> {
        console.log(`RedisCacheAdapter is setting ormCache: ${name} to ${JSON.stringify(data)} with origin ${origin}`);
        await this.redis.set(`ormCache:${name}`, JSON.stringify(data));
    }

    clear(): Promise<void> {
        console.log("RedisCacheAdapter is clearing all keys...");
        return new Promise(resolve => {
            const stream = this.redis.scanStream({match: "ormCache:*"});
            stream.on("data", async keys => {
                if (keys.length) {
                    const pipeline = this.redis.pipeline();
                    keys.forEach((key: string) => {
                        console.log(`\t${key}`);
                        pipeline.del(key);
                    });
                    await pipeline.exec();
                }
            });
            stream.once("end", resolve);
        });
    }
}