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
exports.SeriesResolver = void 0;
const type_graphql_1 = require("type-graphql");
const Series_type_1 = require("./Series.type");
const Series_inputs_1 = require("./Series.inputs");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const ReportCard_Queue_1 = require("../../../jobs/ReportCard/ReportCard.Queue");
let SeriesResolver = class SeriesResolver {
    scheduled_time(series) {
        return this.seriesService.getScheduledTime(series);
    }
    // Return all instances of Series
    async allSeries() {
        return this.seriesService.getAllSeries(true);
    }
    async oneSeries(id) {
        return this.seriesService.getSeriesById(id, true);
    }
    async series(q) {
        return this.seriesService.getSeries(q, true);
    }
    async createSeries(data) {
        return this.seriesService.createSeries(data);
    }
    async updateSeries(data, id) {
        return this.seriesService.updateSeries(data, id);
    }
    async postReportCard(seriesId) {
        await ReportCard_Queue_1.ReportCardQueue.queue.add(seriesId.toString(), { seriesId });
        return true;
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.SeriesService),
    __metadata("design:type", Object)
], SeriesResolver.prototype, "seriesService", void 0);
__decorate([
    (0, type_graphql_1.FieldResolver)(),
    __param(0, (0, type_graphql_1.Root)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Series_type_1.Series]),
    __metadata("design:returntype", Object)
], SeriesResolver.prototype, "scheduled_time", null);
__decorate([
    (0, type_graphql_1.Query)(() => [Series_type_1.Series]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SeriesResolver.prototype, "allSeries", null);
__decorate([
    (0, type_graphql_1.Query)(() => Series_type_1.Series),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], SeriesResolver.prototype, "oneSeries", null);
__decorate([
    (0, type_graphql_1.Query)(() => [Series_type_1.Series]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Series_inputs_1.SeriesQuery]),
    __metadata("design:returntype", Promise)
], SeriesResolver.prototype, "series", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Series_type_1.Series),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Series_inputs_1.SeriesInput]),
    __metadata("design:returntype", Promise)
], SeriesResolver.prototype, "createSeries", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Series_type_1.Series),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Series_inputs_1.SeriesInput, Number]),
    __metadata("design:returntype", Promise)
], SeriesResolver.prototype, "updateSeries", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => Boolean),
    __param(0, (0, type_graphql_1.Arg)("seriesId")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], SeriesResolver.prototype, "postReportCard", null);
SeriesResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => Series_type_1.Series)
], SeriesResolver);
exports.SeriesResolver = SeriesResolver;
