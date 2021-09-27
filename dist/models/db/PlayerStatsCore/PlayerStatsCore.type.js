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
exports.PlayerStatsCore = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const PlayerStatsCore_inputs_1 = require("./PlayerStatsCore.inputs");
const SeriesReplay_type_1 = require("../SeriesReplay/SeriesReplay.type");
const Player_type_1 = require("../Player/Player.type");
const Color_1 = require("../Enums/Color");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
let PlayerStatsCore = class PlayerStatsCore extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        /*
            Assign all values from your CreatePlayerStatsCoreInput here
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
], PlayerStatsCore.prototype, "id", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => SeriesReplay_type_1.SeriesReplay),
    (0, type_graphql_1.Field)(() => SeriesReplay_type_1.SeriesReplay),
    __metadata("design:type", SeriesReplay_type_1.SeriesReplay)
], PlayerStatsCore.prototype, "replay", void 0);
__decorate([
    (0, core_1.Enum)(() => Color_1.Color),
    (0, type_graphql_1.Field)(() => Color_1.Color),
    __metadata("design:type", String)
], PlayerStatsCore.prototype, "color", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Player_type_1.Player, { nullable: true }),
    (0, type_graphql_1.Field)(() => Player_type_1.Player, { nullable: true }),
    __metadata("design:type", Player_type_1.Player)
], PlayerStatsCore.prototype, "player", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCore.prototype, "score", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCore.prototype, "shots", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCore.prototype, "goals", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCore.prototype, "saves", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCore.prototype, "assists", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Boolean),
    __metadata("design:type", Boolean)
], PlayerStatsCore.prototype, "mvp", void 0);
__decorate([
    (0, core_1.Property)({ columnType: "real" }),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCore.prototype, "mvpr", void 0);
PlayerStatsCore = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    __metadata("design:paramtypes", [PlayerStatsCore_inputs_1.PlayerStatsCoreInput])
], PlayerStatsCore);
exports.PlayerStatsCore = PlayerStatsCore;
