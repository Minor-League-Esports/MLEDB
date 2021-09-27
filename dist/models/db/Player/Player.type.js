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
exports.Player = exports.PlayerCore = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const Player_inputs_1 = require("./Player.inputs");
const PlayerAccount_type_1 = require("../PlayerAccount/PlayerAccount.type");
const Team_type_1 = require("../Team/Team.type");
const League_1 = require("../Enums/League");
const Role_1 = require("../Enums/Role");
const Platform_1 = require("../Enums/Platform");
const Timezone_1 = require("../Enums/Timezone");
const PlayerToOrg_type_1 = require("../PlayerToOrg/PlayerToOrg.type");
const OrgTeam_1 = require("../Enums/OrgTeam");
const ModePreference_1 = require("../Enums/ModePreference");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
let PlayerCore = class PlayerCore extends BaseEntity_type_1.BaseEntity {
};
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerCore.prototype, "mleid", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String),
    (0, core_1.Property)(),
    __metadata("design:type", String)
], PlayerCore.prototype, "name", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    (0, core_1.Property)({ default: "-1.0", defaultRaw: "-1.0", columnType: "real" }),
    __metadata("design:type", Number)
], PlayerCore.prototype, "salary", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Team_type_1.Team),
    (0, core_1.ManyToOne)(() => Team_type_1.Team, { default: "FA" }),
    __metadata("design:type", Team_type_1.Team)
], PlayerCore.prototype, "team", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => League_1.League, { defaultValue: League_1.League.UNKNOWN }),
    (0, core_1.Property)({ default: League_1.League.UNKNOWN }),
    __metadata("design:type", String)
], PlayerCore.prototype, "league", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Role_1.Role, { defaultValue: Role_1.Role.NONE }),
    (0, core_1.Property)({ nullable: true }),
    __metadata("design:type", String)
], PlayerCore.prototype, "role", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Platform_1.Platform, { nullable: true }),
    (0, core_1.Property)({ nullable: true }),
    __metadata("design:type", String)
], PlayerCore.prototype, "preferredPlatform", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { nullable: true, defaultValue: 0 }),
    (0, core_1.Property)({ nullable: true, default: 0 }),
    __metadata("design:type", Number)
], PlayerCore.prototype, "peakMMR", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Timezone_1.Timezone, { defaultValue: Timezone_1.Timezone.UNKNOWN }),
    (0, core_1.Property)({ default: Timezone_1.Timezone.UNKNOWN }),
    __metadata("design:type", String)
], PlayerCore.prototype, "timezone", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => String, { nullable: true }),
    (0, core_1.Property)({ nullable: true }),
    __metadata("design:type", String)
], PlayerCore.prototype, "discordId", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => ModePreference_1.ModePreference, { defaultValue: ModePreference_1.ModePreference.BOTH }),
    (0, core_1.Enum)({ items: () => ModePreference_1.ModePreference, default: ModePreference_1.ModePreference.BOTH }),
    __metadata("design:type", String)
], PlayerCore.prototype, "modePreference", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PlayerCore.prototype, "elo", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Boolean, { defaultValue: false }),
    (0, core_1.Property)({ default: false }),
    __metadata("design:type", Boolean)
], PlayerCore.prototype, "suspended", void 0);
PlayerCore = __decorate([
    (0, core_1.Entity)({ abstract: true }),
    (0, type_graphql_1.ObjectType)(),
    (0, core_1.Index)({ properties: ["mleid"] })
], PlayerCore);
exports.PlayerCore = PlayerCore;
let Player = class Player extends PlayerCore {
    constructor(input) {
        /*
            Assign all values from your CreatePlayerInput here
        */
        super();
        this.accounts = new core_1.Collection(this);
        this.orgTeams = new core_1.Collection(this);
        if (input) {
            Object.assign(this, input);
        }
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], Player.prototype, "id", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => [PlayerAccount_type_1.PlayerAccount]),
    (0, core_1.OneToMany)(() => PlayerAccount_type_1.PlayerAccount, "player"),
    __metadata("design:type", Object)
], Player.prototype, "accounts", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => [OrgTeam_1.OrgTeam], { defaultValue: [] }),
    (0, core_1.OneToMany)(() => PlayerToOrg_type_1.PlayerToOrg, pto => pto.player, { lazy: false }),
    __metadata("design:type", Object)
], Player.prototype, "orgTeams", void 0);
Player = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    (0, core_1.Unique)({ properties: ["name"] }),
    __metadata("design:paramtypes", [Player_inputs_1.PlayerInput])
], Player);
exports.Player = Player;
