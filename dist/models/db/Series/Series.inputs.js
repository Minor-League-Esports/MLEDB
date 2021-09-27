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
exports.SeriesQuery = exports.SeriesInput = void 0;
const type_graphql_1 = require("type-graphql");
const League_1 = require("../Enums/League");
const Mode_1 = require("../Enums/Mode");
let SeriesInput = class SeriesInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => League_1.League, { nullable: true }),
    __metadata("design:type", String)
], SeriesInput.prototype, "league", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Mode_1.Mode, { nullable: true }),
    __metadata("design:type", String)
], SeriesInput.prototype, "mode", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Date, { nullable: true }),
    __metadata("design:type", Date)
], SeriesInput.prototype, "submission_timestamp", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Date, { nullable: true }),
    __metadata("design:type", Date)
], SeriesInput.prototype, "scheduled_time", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], SeriesInput.prototype, "fixture", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], SeriesInput.prototype, "scrim", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { nullable: true }),
    __metadata("design:type", String)
], SeriesInput.prototype, "stream_event_message_id", void 0);
SeriesInput = __decorate([
    (0, type_graphql_1.InputType)()
], SeriesInput);
exports.SeriesInput = SeriesInput;
let SeriesQuery = class SeriesQuery extends SeriesInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], SeriesQuery.prototype, "id", void 0);
SeriesQuery = __decorate([
    (0, type_graphql_1.InputType)()
], SeriesQuery);
exports.SeriesQuery = SeriesQuery;
