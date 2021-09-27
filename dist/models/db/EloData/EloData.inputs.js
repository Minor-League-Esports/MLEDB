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
exports.EloDataQuery = exports.EloDataInput = void 0;
const type_graphql_1 = require("type-graphql");
const League_1 = require("../Enums/League");
let EloDataInput = class EloDataInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], EloDataInput.prototype, "player", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], EloDataInput.prototype, "replay", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], EloDataInput.prototype, "elo", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], EloDataInput.prototype, "previousNode", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], EloDataInput.prototype, "nextNode", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], EloDataInput.prototype, "chain", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => League_1.League, { nullable: true }),
    __metadata("design:type", String)
], EloDataInput.prototype, "league", void 0);
EloDataInput = __decorate([
    (0, type_graphql_1.InputType)()
], EloDataInput);
exports.EloDataInput = EloDataInput;
let EloDataQuery = class EloDataQuery extends EloDataInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], EloDataQuery.prototype, "id", void 0);
EloDataQuery = __decorate([
    (0, type_graphql_1.InputType)()
], EloDataQuery);
exports.EloDataQuery = EloDataQuery;
