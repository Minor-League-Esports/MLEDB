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
exports.Season = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const Match_type_1 = require("../Match/Match.type");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
let Season = class Season extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        this.matches = new core_1.Collection(this);
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], Season.prototype, "seasonNumber", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Date),
    __metadata("design:type", Date)
], Season.prototype, "startDate", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Date),
    __metadata("design:type", Date)
], Season.prototype, "endDate", void 0);
__decorate([
    (0, core_1.Property)({ default: false }),
    (0, type_graphql_1.Field)(() => Boolean),
    __metadata("design:type", Boolean)
], Season.prototype, "rosterLocked", void 0);
__decorate([
    (0, core_1.OneToMany)(() => Match_type_1.Match, m => m.season),
    (0, type_graphql_1.Field)(() => [Match_type_1.Match]),
    __metadata("design:type", Object)
], Season.prototype, "matches", void 0);
__decorate([
    (0, core_1.Property)({ nullable: false }),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], Season.prototype, "weekLength", void 0);
Season = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    __metadata("design:paramtypes", [Object])
], Season);
exports.Season = Season;
