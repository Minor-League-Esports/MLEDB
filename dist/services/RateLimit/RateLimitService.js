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
exports.RateLimitService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
let RateLimitService = class RateLimitService {
    getCommandKey(userId, commandId) {
        return `RateLimit:${userId}:${commandId}`;
    }
    async limit(userId, commandId, timeout) {
        const now = new Date();
        const key = this.getCommandKey(userId, commandId);
        const then = await this.redis.get(key);
        // If a value exists in redis already
        if (then) {
            const expiry = Number.parseInt(then);
            // If now is before the expiry time
            if (now.getTime() < expiry) {
                // Fail
                return {
                    success: false,
                    secondsLeft: (expiry - now.getTime()) / 1000
                };
            }
            else {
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
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.Redis),
    __metadata("design:type", Object)
], RateLimitService.prototype, "redis", void 0);
RateLimitService = __decorate([
    (0, inversify_1.injectable)()
], RateLimitService);
exports.RateLimitService = RateLimitService;
