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
exports.Team = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const Team_inputs_1 = require("./Team.inputs");
const Player_type_1 = require("../Player/Player.type");
const Division_type_1 = require("../Division/Division.type");
const TeamToCaptain_type_1 = require("../TeamToCaptain/TeamToCaptain.type");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
const TeamBranding_type_1 = require("../TeamBranding/TeamBranding.type");
let Team = class Team extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        this.players = new core_1.Collection(this);
        this.captains = new core_1.Collection(this);
        /*
            Assign all values from your CreateTeamInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => String),
    __metadata("design:type", String)
], Team.prototype, "name", void 0);
__decorate([
    (0, core_1.OneToMany)(() => Player_type_1.Player, p => p.team),
    (0, type_graphql_1.Field)(() => [Player_type_1.Player], { defaultValue: [] }),
    __metadata("design:type", Object)
], Team.prototype, "players", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Division_type_1.Division, { default: "N/A" }),
    (0, type_graphql_1.Field)(() => Division_type_1.Division),
    __metadata("design:type", Division_type_1.Division)
], Team.prototype, "division", void 0);
__decorate([
    (0, core_1.OneToOne)({ entity: () => Player_type_1.Player, nullable: true }),
    (0, type_graphql_1.Field)(() => Player_type_1.Player, { nullable: true }),
    __metadata("design:type", Object)
], Team.prototype, "franchiseManager", void 0);
__decorate([
    (0, core_1.OneToOne)({ entity: () => Player_type_1.Player, nullable: true }),
    (0, type_graphql_1.Field)(() => Player_type_1.Player, { nullable: true }),
    __metadata("design:type", Object)
], Team.prototype, "generalManager", void 0);
__decorate([
    (0, core_1.OneToOne)({ entity: () => Player_type_1.Player, nullable: true }),
    (0, type_graphql_1.Field)(() => Player_type_1.Player, { nullable: true }),
    __metadata("design:type", Object)
], Team.prototype, "doublesAssistantGeneralManager", void 0);
__decorate([
    (0, core_1.OneToOne)({ entity: () => Player_type_1.Player, nullable: true }),
    (0, type_graphql_1.Field)(() => Player_type_1.Player, { nullable: true }),
    __metadata("design:type", Object)
], Team.prototype, "standardAssistantGeneralManager", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => [Player_type_1.Player], { nullable: true }),
    (0, core_1.OneToMany)(() => TeamToCaptain_type_1.TeamToCaptain, ttc => ttc.team),
    __metadata("design:type", Object)
], Team.prototype, "captains", void 0);
__decorate([
    (0, core_1.OneToOne)({ entity: () => Player_type_1.Player, nullable: true }),
    (0, type_graphql_1.Field)(() => Player_type_1.Player, { nullable: true }),
    __metadata("design:type", Object)
], Team.prototype, "prSupport", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { defaultValue: 0 }),
    __metadata("design:type", Number)
], Team.prototype, "averageSalary", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Number, { defaultValue: 0 }),
    __metadata("design:type", Number)
], Team.prototype, "totalSalary", void 0);
__decorate([
    (0, core_1.Property)({ default: "" }),
    (0, type_graphql_1.Field)(() => String, { defaultValue: "" }),
    __metadata("design:type", String)
], Team.prototype, "callsign", void 0);
__decorate([
    (0, core_1.OneToOne)({ nullable: true, entity: () => TeamBranding_type_1.TeamBranding }),
    (0, type_graphql_1.Field)(() => TeamBranding_type_1.TeamBranding, { nullable: true }),
    __metadata("design:type", TeamBranding_type_1.TeamBranding)
], Team.prototype, "branding", void 0);
Team = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    __metadata("design:paramtypes", [Team_inputs_1.TeamInput])
], Team);
exports.Team = Team;
