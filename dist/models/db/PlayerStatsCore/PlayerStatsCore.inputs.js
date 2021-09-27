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
exports.PlayerStatsCoreQuery = exports.PlayerStatsCoreInput = void 0;
const type_graphql_1 = require("type-graphql");
let PlayerStatsCoreInput = class PlayerStatsCoreInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCoreInput.prototype, "replay", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCoreInput.prototype, "player", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCoreInput.prototype, "score", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCoreInput.prototype, "shots", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCoreInput.prototype, "goals", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCoreInput.prototype, "saves", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerStatsCoreInput.prototype, "assists", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Boolean),
    __metadata("design:type", Boolean)
], PlayerStatsCoreInput.prototype, "mvp", void 0);
PlayerStatsCoreInput = __decorate([
    (0, type_graphql_1.InputType)()
], PlayerStatsCoreInput);
exports.PlayerStatsCoreInput = PlayerStatsCoreInput;
let PlayerStatsCoreQuery = class PlayerStatsCoreQuery extends PlayerStatsCoreInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], PlayerStatsCoreQuery.prototype, "id", void 0);
PlayerStatsCoreQuery = __decorate([
    (0, type_graphql_1.InputType)()
], PlayerStatsCoreQuery);
exports.PlayerStatsCoreQuery = PlayerStatsCoreQuery;
