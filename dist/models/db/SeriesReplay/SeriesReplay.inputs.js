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
exports.SeriesReplayQuery = exports.SeriesReplayInput = void 0;
const type_graphql_1 = require("type-graphql");
const Map_1 = require("../Enums/Map");
let SeriesReplayInput = class SeriesReplayInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Map_1.Map, { nullable: true }),
    __metadata("design:type", String)
], SeriesReplayInput.prototype, "map", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { nullable: true }),
    __metadata("design:type", String)
], SeriesReplayInput.prototype, "match_guid", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], SeriesReplayInput.prototype, "duration", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Boolean, { nullable: true }),
    __metadata("design:type", Boolean)
], SeriesReplayInput.prototype, "overtime", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], SeriesReplayInput.prototype, "series", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { nullable: true }),
    __metadata("design:type", String)
], SeriesReplayInput.prototype, "team", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Date, { nullable: true }),
    __metadata("design:type", Date)
], SeriesReplayInput.prototype, "played", void 0);
SeriesReplayInput = __decorate([
    (0, type_graphql_1.InputType)()
], SeriesReplayInput);
exports.SeriesReplayInput = SeriesReplayInput;
let SeriesReplayQuery = class SeriesReplayQuery extends SeriesReplayInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], SeriesReplayQuery.prototype, "id", void 0);
SeriesReplayQuery = __decorate([
    (0, type_graphql_1.InputType)()
], SeriesReplayQuery);
exports.SeriesReplayQuery = SeriesReplayQuery;
