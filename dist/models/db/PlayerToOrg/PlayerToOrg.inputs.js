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
exports.PlayerToOrgQuery = exports.PlayerToOrgInput = void 0;
const type_graphql_1 = require("type-graphql");
const OrgTeam_1 = require("../Enums/OrgTeam");
let PlayerToOrgInput = class PlayerToOrgInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], PlayerToOrgInput.prototype, "player", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => OrgTeam_1.OrgTeam, { nullable: true }),
    __metadata("design:type", Number)
], PlayerToOrgInput.prototype, "orgTeam", void 0);
PlayerToOrgInput = __decorate([
    (0, type_graphql_1.InputType)()
], PlayerToOrgInput);
exports.PlayerToOrgInput = PlayerToOrgInput;
let PlayerToOrgQuery = class PlayerToOrgQuery extends PlayerToOrgInput {
};
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true }),
    __metadata("design:type", Number)
], PlayerToOrgQuery.prototype, "id", void 0);
PlayerToOrgQuery = __decorate([
    (0, type_graphql_1.InputType)()
], PlayerToOrgQuery);
exports.PlayerToOrgQuery = PlayerToOrgQuery;
