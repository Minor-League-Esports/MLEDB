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
exports.SeriesReplayResolver = void 0;
const type_graphql_1 = require("type-graphql");
const SeriesReplay_type_1 = require("./SeriesReplay.type");
const SeriesReplay_inputs_1 = require("./SeriesReplay.inputs");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
let SeriesReplayResolver = class SeriesReplayResolver {
    // Return all instances of SeriesReplay
    async allSeriesReplays() {
        return this.seriesService.getAllSeriesReplays(true);
    }
    async seriesReplay(id) {
        return this.seriesService.getSeriesReplayById(id, true);
    }
    async seriesReplays(q) {
        return this.seriesService.getSeriesReplays(q, true);
    }
    async createSeriesReplay(data) {
        return this.seriesService.createSeriesReplay(data);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SeriesReplayService),
    __metadata("design:type", Object)
], SeriesReplayResolver.prototype, "seriesService", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [SeriesReplay_type_1.SeriesReplay]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SeriesReplayResolver.prototype, "allSeriesReplays", null);
__decorate([
    (0, type_graphql_1.Query)(() => SeriesReplay_type_1.SeriesReplay),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], SeriesReplayResolver.prototype, "seriesReplay", null);
__decorate([
    (0, type_graphql_1.Query)(() => [SeriesReplay_type_1.SeriesReplay]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SeriesReplay_inputs_1.SeriesReplayQuery]),
    __metadata("design:returntype", Promise)
], SeriesReplayResolver.prototype, "seriesReplays", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => SeriesReplay_type_1.SeriesReplay),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SeriesReplay_inputs_1.SeriesReplayInput]),
    __metadata("design:returntype", Promise)
], SeriesReplayResolver.prototype, "createSeriesReplay", null);
SeriesReplayResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => SeriesReplay_type_1.SeriesReplay)
], SeriesReplayResolver);
exports.SeriesReplayResolver = SeriesReplayResolver;
