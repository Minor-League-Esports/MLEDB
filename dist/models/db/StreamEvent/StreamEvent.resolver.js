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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StreamEventResolver = void 0;
const type_graphql_1 = require("type-graphql");
const StreamEvent_type_1 = require("./StreamEvent.type");
const StreamEvent_inputs_1 = require("./StreamEvent.inputs");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
let StreamEventResolver = class StreamEventResolver {
    // Return all instances of StreamEvent
    async allStreamEvents() {
        return this.streamEventService.getAllStreamEvent(true);
    }
    async streamEvent(id) {
        return this.streamEventService.getStreamEventById(id, true);
    }
    async streamEvents(q) {
        return this.streamEventService.getStreamEvent(q, true);
    }
    async createStreamEvent(data) {
        return this.streamEventService.createStreamEvent(data);
    }
    async updateStreamEvent(data, id) {
        return this.streamEventService.updateStreamEvent(data, id);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.StreamEventService),
    __metadata("design:type", Object)
], StreamEventResolver.prototype, "streamEventService", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [StreamEvent_type_1.StreamEvent]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], StreamEventResolver.prototype, "allStreamEvents", null);
__decorate([
    (0, type_graphql_1.Query)(() => StreamEvent_type_1.StreamEvent),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], StreamEventResolver.prototype, "streamEvent", null);
__decorate([
    (0, type_graphql_1.Query)(() => [StreamEvent_type_1.StreamEvent]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StreamEvent_inputs_1.StreamEventQuery]),
    __metadata("design:returntype", Promise)
], StreamEventResolver.prototype, "streamEvents", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => StreamEvent_type_1.StreamEvent),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StreamEvent_inputs_1.StreamEventInput]),
    __metadata("design:returntype", Promise)
], StreamEventResolver.prototype, "createStreamEvent", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => StreamEvent_type_1.StreamEvent),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [StreamEvent_inputs_1.StreamEventInput, Number]),
    __metadata("design:returntype", Promise)
], StreamEventResolver.prototype, "updateStreamEvent", null);
StreamEventResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => StreamEvent_type_1.StreamEvent)
], StreamEventResolver);
exports.StreamEventResolver = StreamEventResolver;
