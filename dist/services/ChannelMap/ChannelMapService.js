"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChannelMapService = void 0;
const inversify_1 = require("inversify");
const core_1 = require("@mikro-orm/core");
const types_1 = require("../types");
const ChannelMap_type_1 = require("../../models/db/ChannelMap/ChannelMap.type");
const ChannelType_1 = require("../../models/db/Enums/ChannelType");
let ChannelMapService = class ChannelMapService {
    async getChannelIdByType(type) {
        switch (type) {
            case ChannelType_1.ChannelType.DIRECT_MESSAGE:
                throw new Error("Cannot get a channel id for direct messages!");
            case ChannelType_1.ChannelType.FALLBACK:
                return "786447782177013770";
            default: {
                const cachedValue = await this.redis.get(`channel-type-cache-${type}`);
                if (cachedValue) {
                    return cachedValue;
                }
                else {
                    const dbValue = (await this.orm.em.findOneOrFail(ChannelMap_type_1.ChannelMap, { channelType: type })).channelId;
                    await this.redis.set(`channel-type-cache-${type}`, dbValue);
                    return dbValue;
                }
            }
        }
    }
    async getChannelTypesById(channelId) {
        return (await this.orm.em.find(ChannelMap_type_1.ChannelMap, { channelId })).map(v => v.channelType);
    }
    async createChannelMap(channelId, type) {
        const channelMap = new ChannelMap_type_1.ChannelMap();
        channelMap.channelId = channelId;
        channelMap.channelType = type;
        await Promise.all([
            this.orm.em.persistAndFlush(channelMap),
            this.redis.set(`channel-type-cache-${type}`, channelId)
        ]);
        return channelMap;
    }
    async updateChannelMap(channelId, type) {
        const channelMap = await this.orm.em.findOneOrFail(ChannelMap_type_1.ChannelMap, { channelType: type });
        channelMap.channelId = channelId;
        await Promise.all([
            this.orm.em.persistAndFlush(channelMap),
            this.redis.set(`channel-type-cache-${type}`, channelId)
        ]);
        return channelMap;
    }
    async deleteChannelMapByType(channelType) {
        const value = await this.orm.em.findOneOrFail(ChannelMap_type_1.ChannelMap, { channelType });
        await Promise.all([
            this.orm.em.removeAndFlush(value),
            this.redis.expire(`channel-type-cache-${channelType}`, 0)
        ]);
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], ChannelMapService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.Redis),
    __metadata("design:type", Object)
], ChannelMapService.prototype, "redis", void 0);
ChannelMapService = __decorate([
    (0, inversify_1.injectable)()
], ChannelMapService);
exports.ChannelMapService = ChannelMapService;
