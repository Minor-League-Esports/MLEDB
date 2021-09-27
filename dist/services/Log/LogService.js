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
exports.LogService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
const discord_1 = require("@typeit/discord");
const ChannelType_1 = require("../../models/db/Enums/ChannelType");
let LogService = class LogService {
    constructor() {
        this._debug = process.env.DEBUG === "true";
    }
    console(type, msg, title = "", date = new Date()) {
        let message = msg;
        try {
            message = JSON.parse(msg);
        }
        catch (_a) {
            // Do nothing?
        }
        // const prefix = `[ls | ${type}]`;
        // console.log(`${prefix} ${date.toUTCString()} ${title} \n${msg.slice()}`.replace(/\r?\n/g, `\n${prefix} `));
        console.log(JSON.stringify({
            timestamp: date.getTime(),
            title,
            message,
            level: type
        }));
    }
    async log(msg, title = "", url, forceDiscord = false) {
        var _a;
        if (!(msg instanceof String || typeof msg === "string"))
            msg = JSON.stringify(msg);
        const date = new Date();
        this.console("INFO", msg, title, date);
        if (this._debug || forceDiscord) {
            const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType_1.ChannelType.FALLBACK);
            const fallbackChannel = await this.client.channels.fetch(fallbackChannelId);
            // Using old embed format to get around child process version differences.
            const embed = {
                color: "GREY",
                title: `${title.substring(0, 256)}`,
                fields: [
                    {
                        name: "Context",
                        value: (_a = process.env.context) !== null && _a !== void 0 ? _a : "Unknown"
                    }
                ],
                description: `${url ? `[Message](${url})` : ""}\n\`\`\`${msg.substring(0, 2000)}\`\`\``,
                timestamp: date
            };
            fallbackChannel.send({ embed });
        }
    }
    async warn(msg, title = "WARNING", url) {
        msg = msg.toString();
        const date = new Date();
        this.console("WARN", msg, title, date);
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType_1.ChannelType.FALLBACK);
        const fallbackChannel = await this.client.channels.fetch(fallbackChannelId);
        fallbackChannel.send({ embed: {
                color: "YELLOW",
                title: `${title.substring(0, 256)}`,
                description: `${url ? `[Message](${url})` : ""}\n\`\`\`${JSON.stringify(msg, null, 2).substring(0, 2000)}\`\`\``,
                timestamp: date
            } });
    }
    async error(msg, title = "ERROR", url) {
        msg = msg.toString();
        const date = new Date();
        this.console("ERROR", msg, title, date);
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType_1.ChannelType.FALLBACK);
        const fallbackChannel = await this.client.channels.fetch(fallbackChannelId);
        fallbackChannel.send({ embed: {
                color: "RED",
                title: `${title.substring(0, 256)}`,
                description: `${url ? `[Message](${url})` : ""}\n\`\`\`${JSON.stringify(msg, null, 2).substring(0, 2000)}\`\`\``,
                timestamp: date
            } });
        if (process.env.NODE_ENV == "production") {
            await fallbackChannel.send("<@&881194215244193852> fix this ^^");
        }
    }
    reportException(e, title) {
        var _a, _b;
        return this.warn(`${(_a = e === null || e === void 0 ? void 0 : e.message) !== null && _a !== void 0 ? _a : "No Message Given!"}\n${(_b = e === null || e === void 0 ? void 0 : e.stack) !== null && _b !== void 0 ? _b : "No Stack Given!"}`, title !== null && title !== void 0 ? title : "No Title Given!");
    }
    async debug(msg, title = "DEBUG", url) {
        msg = msg.toString();
        // Always console log debug stuff
        const date = new Date();
        this.console("DEBUG", msg, title, date);
        if (this._debug) {
            const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType_1.ChannelType.FALLBACK);
            const fallbackChannel = await this.client.channels.fetch(fallbackChannelId);
            // Using old embed format to get around child process version differences.
            fallbackChannel.send({ embed: {
                    color: "BLUE",
                    title: `${title.substring(0, 256)}`,
                    description: `${url ? `[Message](${url})` : ""}\n\`\`\`${JSON.stringify(msg, null, 2).substring(0, 2000)}\`\`\``,
                    timestamp: date
                } });
        }
        return Promise.resolve();
    }
    async getLogChannel() {
        const fallbackChannelId = await this.channelMapService.getChannelIdByType(ChannelType_1.ChannelType.FALLBACK);
        return await this.client.channels.fetch(fallbackChannelId);
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordClient),
    __metadata("design:type", discord_1.Client)
], LogService.prototype, "client", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ChannelMapService),
    __metadata("design:type", Object)
], LogService.prototype, "channelMapService", void 0);
LogService = __decorate([
    (0, inversify_1.injectable)()
], LogService);
exports.LogService = LogService;
