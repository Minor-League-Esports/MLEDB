"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRedis = void 0;
const ioredis_1 = __importDefault(require("ioredis"));
let redis;
function getRedis() {
    var _a;
    if (redis)
        return redis;
    const host = process.env["REDIS_HOST"] ? process.env["REDIS_HOST"] : "redis";
    const port = process.env["REDIS_PORT"] ? parseInt(process.env["REDIS_PORT"]) : 6379;
    redis = new ioredis_1.default({
        port,
        host,
        password: (_a = process.env["REDIS_PASSWORD"]) !== null && _a !== void 0 ? _a : "",
        keepAlive: 300,
        connectTimeout: 0
    });
    return redis;
}
exports.getRedis = getRedis;
