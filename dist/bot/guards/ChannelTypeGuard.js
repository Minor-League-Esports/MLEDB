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
exports.ChannelTypeGuard = void 0;
const inversify_config_1 = require("../../services/inversify.config");
const types_1 = require("../../services/types");
const ChannelType_1 = require("../../models/db/Enums/ChannelType");
class ChannelGuard {
    Init(type) {
        if (type === ChannelType_1.ChannelType.DIRECT_MESSAGE) {
            // Direct Message
            return async ([message], client, next) => {
                if (message.channel.type === "dm")
                    await next();
            };
        }
        else {
            return async ([message], client, next) => {
                // We check the expected channel every time because it /can/ update and we aren't
                // using a global state manager. So this needs to be inside the function.
                // Redis is caching this info so it should be quick enough.
                const expectedChannel = await this.channelMapService.getChannelIdByType(type);
                if (message.channel.id === expectedChannel)
                    await next();
            };
        }
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ChannelMapService),
    __metadata("design:type", Object)
], ChannelGuard.prototype, "channelMapService", void 0);
const output = new ChannelGuard();
exports.ChannelTypeGuard = output.Init.bind(output);
