import { inject, injectable } from "inversify";
import { MikroORM } from "@mikro-orm/core";
import { TYPES } from "../types";
import { ChannelMap } from "../../models/db/ChannelMap/ChannelMap.type";
import { ChannelType } from "../../models/db/Enums/ChannelType";
import { Redis } from "ioredis";

export interface IChannelMapService {
    getChannelIdByType(type: ChannelType): Promise<string>;

    getChannelTypesById(channelId: string): Promise<ChannelType[]>;

    createChannelMap(channelId: string, type: ChannelType): Promise<ChannelMap>;

    updateChannelMap(channelId: string, type: ChannelType): Promise<ChannelMap>;

    deleteChannelMapByType(channelType: ChannelType): Promise<void>;
}

@injectable()
export class ChannelMapService implements IChannelMapService {
    @inject(TYPES.ORM) orm: MikroORM;
    @inject(TYPES.Redis) redis: Redis;

    async getChannelIdByType(type: ChannelType): Promise<string> {
        switch (type) {
            case ChannelType.DIRECT_MESSAGE:
                throw new Error("Cannot get a channel id for direct messages!");
            case ChannelType.FALLBACK:
                return "786447782177013770";
            default: {
                const cachedValue = await this.redis.get(`channel-type-cache-${type}`);
                if (cachedValue) {
                    return cachedValue;
                } else {
                    const dbValue = (
                        await this.orm.em.findOneOrFail(ChannelMap, {
                            channelType: type,
                        })
                    ).channelId;
                    await this.redis.set(`channel-type-cache-${type}`, dbValue);
                    return dbValue;
                }
            }
        }
    }

    async getChannelTypesById(channelId: string): Promise<ChannelType[]> {
        return (await this.orm.em.find(ChannelMap, { channelId })).map(v => v.channelType);
    }

    async createChannelMap(channelId: string, type: ChannelType): Promise<ChannelMap> {
        const channelMap = new ChannelMap();
        channelMap.channelId = channelId;
        channelMap.channelType = type;
        await Promise.all([
            this.orm.em.persistAndFlush(channelMap),
            this.redis.set(`channel-type-cache-${type}`, channelId),
        ]);
        return channelMap;
    }

    async updateChannelMap(channelId: string, type: ChannelType): Promise<ChannelMap> {
        const channelMap = await this.orm.em.findOneOrFail(ChannelMap, {
            channelType: type,
        });
        channelMap.channelId = channelId;
        await Promise.all([
            this.orm.em.persistAndFlush(channelMap),
            this.redis.set(`channel-type-cache-${type}`, channelId),
        ]);
        return channelMap;
    }

    async deleteChannelMapByType(channelType: ChannelType): Promise<void> {
        const value = await this.orm.em.findOneOrFail(ChannelMap, {
            channelType,
        });

        await Promise.all([
            this.orm.em.removeAndFlush(value),
            this.redis.expire(`channel-type-cache-${channelType}`, 0),
        ]);
    }
}
