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
exports.SeriesReplay = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const Map_1 = require("../Enums/Map");
const Series_type_1 = require("../Series/Series.type");
const Team_type_1 = require("../Team/Team.type");
const TeamCoreStats_type_1 = require("../TeamCoreStats/TeamCoreStats.type");
const PlayerStatsCore_type_1 = require("../PlayerStatsCore/PlayerStatsCore.type");
const PlayerStats_type_1 = require("../PlayerStats/PlayerStats.type");
const Color_1 = require("../Enums/Color");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
let SeriesReplay = class SeriesReplay extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        this.teamStats = new core_1.Collection(this);
        this.playerCoreStats = new core_1.Collection(this);
        this.playerExtraStats = new core_1.Collection(this);
        /*
            Assign all values from your CreateSeriesReplayInput here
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
], SeriesReplay.prototype, "id", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => Map_1.Map),
    __metadata("design:type", String)
], SeriesReplay.prototype, "map", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => String),
    __metadata("design:type", String)
], SeriesReplay.prototype, "matchGuid", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => String),
    __metadata("design:type", String)
], SeriesReplay.prototype, "ballchasingId", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], SeriesReplay.prototype, "duration", void 0);
__decorate([
    (0, core_1.Property)({ columnType: "boolean", default: false }),
    (0, type_graphql_1.Field)(() => Boolean),
    __metadata("design:type", Boolean)
], SeriesReplay.prototype, "ncp", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Boolean),
    __metadata("design:type", Boolean)
], SeriesReplay.prototype, "overtime", void 0);
__decorate([
    (0, core_1.Property)({ default: 0 }),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], SeriesReplay.prototype, "overtimeSeconds", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Series_type_1.Series),
    (0, type_graphql_1.Field)(() => Series_type_1.Series),
    __metadata("design:type", Series_type_1.Series)
], SeriesReplay.prototype, "series", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Team_type_1.Team, { nullable: true }),
    (0, type_graphql_1.Field)(() => Team_type_1.Team, { nullable: true }),
    __metadata("design:type", Object)
], SeriesReplay.prototype, "winningTeam", void 0);
__decorate([
    (0, core_1.Enum)({ items: () => Color_1.Color, nullable: true }),
    (0, type_graphql_1.Field)(() => Color_1.Color),
    __metadata("design:type", String)
], SeriesReplay.prototype, "winningColor", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => Date),
    __metadata("design:type", Date)
], SeriesReplay.prototype, "played", void 0);
__decorate([
    (0, core_1.OneToMany)(() => TeamCoreStats_type_1.TeamCoreStats, tcs => tcs.replay, { serializer: v => v.toJSON(), serializedName: "teamStatsArray" }),
    (0, type_graphql_1.Field)(() => [TeamCoreStats_type_1.TeamCoreStats]),
    __metadata("design:type", Object)
], SeriesReplay.prototype, "teamStats", void 0);
__decorate([
    (0, core_1.OneToMany)(() => PlayerStatsCore_type_1.PlayerStatsCore, psc => psc.replay, { serializer: v => v.toJSON(), serializedName: "playerCoreStatsArray" }),
    (0, type_graphql_1.Field)(() => [PlayerStatsCore_type_1.PlayerStatsCore]),
    __metadata("design:type", Object)
], SeriesReplay.prototype, "playerCoreStats", void 0);
__decorate([
    (0, core_1.OneToMany)(() => PlayerStats_type_1.PlayerStats, ps => ps.replay, { serializer: v => v.toJSON(), serializedName: "playerExtraStatsArray" }),
    (0, type_graphql_1.Field)(() => [PlayerStats_type_1.PlayerStats]),
    __metadata("design:type", Object)
], SeriesReplay.prototype, "playerExtraStats", void 0);
__decorate([
    (0, core_1.Property)({ default: false }),
    (0, type_graphql_1.Field)(() => Boolean),
    __metadata("design:type", Boolean)
], SeriesReplay.prototype, "isDummy", void 0);
SeriesReplay = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    (0, core_1.Unique)({ properties: ["matchGuid"] }),
    __metadata("design:paramtypes", [Object])
], SeriesReplay);
exports.SeriesReplay = SeriesReplay;
