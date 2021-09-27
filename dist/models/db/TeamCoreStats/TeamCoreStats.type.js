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
exports.TeamCoreStats = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const TeamCoreStats_inputs_1 = require("./TeamCoreStats.inputs");
const SeriesReplay_type_1 = require("../SeriesReplay/SeriesReplay.type");
const Team_type_1 = require("../Team/Team.type");
const Color_1 = require("../Enums/Color");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
let TeamCoreStats = class TeamCoreStats extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        /*
            Assign all values from your CreateTeamCoreStatsInput here
        */
        if (input) {
            Object.assign(this, input);
        }
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], TeamCoreStats.prototype, "id", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => SeriesReplay_type_1.SeriesReplay),
    (0, type_graphql_1.Field)(() => SeriesReplay_type_1.SeriesReplay),
    __metadata("design:type", SeriesReplay_type_1.SeriesReplay)
], TeamCoreStats.prototype, "replay", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Team_type_1.Team, { nullable: true }),
    (0, type_graphql_1.Field)(() => Team_type_1.Team, { nullable: true }),
    __metadata("design:type", Team_type_1.Team)
], TeamCoreStats.prototype, "team", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => Color_1.Color, { nullable: true }),
    __metadata("design:type", String)
], TeamCoreStats.prototype, "color", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], TeamCoreStats.prototype, "goals", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], TeamCoreStats.prototype, "goals_against", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], TeamCoreStats.prototype, "possession_time", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], TeamCoreStats.prototype, "time_in_side", void 0);
TeamCoreStats = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    __metadata("design:paramtypes", [TeamCoreStats_inputs_1.TeamCoreStatsInput])
], TeamCoreStats);
exports.TeamCoreStats = TeamCoreStats;
