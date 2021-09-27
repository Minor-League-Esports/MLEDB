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
exports.FixtureQuery = exports.FixtureInput = void 0;
const type_graphql_1 = require("type-graphql");
let FixtureInput = class FixtureInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => String, { nullable: true }),
    __metadata("design:type", String)
], FixtureInput.prototype, "home", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { nullable: true }),
    __metadata("design:type", String)
], FixtureInput.prototype, "away", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], FixtureInput.prototype, "match", void 0);
FixtureInput = __decorate([
    (0, type_graphql_1.InputType)()
], FixtureInput);
exports.FixtureInput = FixtureInput;
let FixtureQuery = class FixtureQuery extends FixtureInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], FixtureQuery.prototype, "id", void 0);
FixtureQuery = __decorate([
    (0, type_graphql_1.InputType)()
], FixtureQuery);
exports.FixtureQuery = FixtureQuery;
