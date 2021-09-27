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
var EloData_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.EloData = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const EloData_inputs_1 = require("./EloData.inputs");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
const Player_type_1 = require("../Player/Player.type");
const SeriesReplay_type_1 = require("../SeriesReplay/SeriesReplay.type");
const League_1 = require("../Enums/League");
let EloData = EloData_1 = class EloData extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        /*
            Assign all values from your CreateEloDataInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], EloData.prototype, "id", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Player_type_1.Player),
    (0, type_graphql_1.Field)(() => Player_type_1.Player),
    __metadata("design:type", Player_type_1.Player)
], EloData.prototype, "player", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => SeriesReplay_type_1.SeriesReplay, { nullable: true, cascade: [] }),
    (0, type_graphql_1.Field)(() => SeriesReplay_type_1.SeriesReplay, { nullable: true }),
    __metadata("design:type", SeriesReplay_type_1.SeriesReplay)
], EloData.prototype, "replay", void 0);
__decorate([
    (0, core_1.Property)({ columnType: "real" }),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], EloData.prototype, "elo", void 0);
__decorate([
    (0, core_1.OneToOne)({ entity: () => EloData_1, nullable: true }),
    (0, type_graphql_1.Field)(() => EloData_1, { nullable: true }),
    __metadata("design:type", EloData)
], EloData.prototype, "previousNode", void 0);
__decorate([
    (0, core_1.OneToOne)({ entity: () => EloData_1, nullable: true }),
    (0, type_graphql_1.Field)(() => EloData_1, { nullable: true }),
    __metadata("design:type", EloData)
], EloData.prototype, "nextNode", void 0);
__decorate([
    (0, core_1.Property)({ default: 0 }),
    (0, type_graphql_1.Field)(() => Number, { defaultValue: 0 }),
    __metadata("design:type", Number)
], EloData.prototype, "chain", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => League_1.League, { nullable: true }),
    __metadata("design:type", String)
], EloData.prototype, "league", void 0);
EloData = EloData_1 = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    (0, core_1.Unique)({ properties: ["nextNode"] }),
    (0, core_1.Unique)({ properties: ["previousNode"] }),
    (0, core_1.Unique)({ properties: ["player", "replay"] }),
    __metadata("design:paramtypes", [EloData_inputs_1.EloDataInput])
], EloData);
exports.EloData = EloData;
