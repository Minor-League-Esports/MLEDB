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
exports.PlayerQuery = exports.PlayerInput = void 0;
const type_graphql_1 = require("type-graphql");
const League_1 = require("../Enums/League");
const Role_1 = require("../Enums/Role");
const Platform_1 = require("../Enums/Platform");
const Timezone_1 = require("../Enums/Timezone");
const ModePreference_1 = require("../Enums/ModePreference");
let PlayerInput = class PlayerInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], PlayerInput.prototype, "mleid", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { nullable: true }),
    __metadata("design:type", String)
], PlayerInput.prototype, "name", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], PlayerInput.prototype, "salary", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { nullable: true }),
    __metadata("design:type", String)
], PlayerInput.prototype, "team", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => League_1.League, { nullable: true }),
    __metadata("design:type", String)
], PlayerInput.prototype, "league", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Role_1.Role, { nullable: true }),
    __metadata("design:type", String)
], PlayerInput.prototype, "role", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Platform_1.Platform, { nullable: true }),
    __metadata("design:type", String)
], PlayerInput.prototype, "preferredPlatform", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => ModePreference_1.ModePreference, { nullable: true }),
    __metadata("design:type", String)
], PlayerInput.prototype, "modePreference", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], PlayerInput.prototype, "peakMMR", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Timezone_1.Timezone, { nullable: true }),
    __metadata("design:type", String)
], PlayerInput.prototype, "timezone", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { nullable: true }),
    __metadata("design:type", String)
], PlayerInput.prototype, "discordId", void 0);
PlayerInput = __decorate([
    (0, type_graphql_1.InputType)()
], PlayerInput);
exports.PlayerInput = PlayerInput;
let PlayerQuery = class PlayerQuery extends PlayerInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], PlayerQuery.prototype, "id", void 0);
PlayerQuery = __decorate([
    (0, type_graphql_1.InputType)()
], PlayerQuery);
exports.PlayerQuery = PlayerQuery;
