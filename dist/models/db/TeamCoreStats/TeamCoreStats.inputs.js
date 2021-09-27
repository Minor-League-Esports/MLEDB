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
exports.TeamCoreStatsQuery = exports.TeamCoreStatsInput = void 0;
const type_graphql_1 = require("type-graphql");
const Color_1 = require("../Enums/Color");
let TeamCoreStatsInput = class TeamCoreStatsInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], TeamCoreStatsInput.prototype, "replay", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String),
    __metadata("design:type", String)
], TeamCoreStatsInput.prototype, "team", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Color_1.Color),
    __metadata("design:type", String)
], TeamCoreStatsInput.prototype, "color", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], TeamCoreStatsInput.prototype, "goals", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], TeamCoreStatsInput.prototype, "goals_against", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], TeamCoreStatsInput.prototype, "possession_time", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], TeamCoreStatsInput.prototype, "time_in_side", void 0);
TeamCoreStatsInput = __decorate([
    (0, type_graphql_1.InputType)()
], TeamCoreStatsInput);
exports.TeamCoreStatsInput = TeamCoreStatsInput;
let TeamCoreStatsQuery = class TeamCoreStatsQuery extends TeamCoreStatsInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], TeamCoreStatsQuery.prototype, "id", void 0);
TeamCoreStatsQuery = __decorate([
    (0, type_graphql_1.InputType)()
], TeamCoreStatsQuery);
exports.TeamCoreStatsQuery = TeamCoreStatsQuery;
