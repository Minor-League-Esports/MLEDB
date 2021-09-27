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
exports.PlayerToOrg = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const PlayerToOrg_inputs_1 = require("./PlayerToOrg.inputs");
const Player_type_1 = require("../Player/Player.type");
const OrgTeam_1 = require("../Enums/OrgTeam");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
let PlayerToOrg = class PlayerToOrg extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        /*
            Assign all values from your CreatePlayerToOrgInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerToOrg.prototype, "id", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Player_type_1.Player),
    __metadata("design:type", Player_type_1.Player)
], PlayerToOrg.prototype, "player", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => OrgTeam_1.OrgTeam),
    (0, core_1.Property)(),
    __metadata("design:type", Number)
], PlayerToOrg.prototype, "orgTeam", void 0);
PlayerToOrg = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    __metadata("design:paramtypes", [PlayerToOrg_inputs_1.PlayerToOrgInput])
], PlayerToOrg);
exports.PlayerToOrg = PlayerToOrg;
