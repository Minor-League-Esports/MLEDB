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
exports.TeamToCaptain = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const TeamToCaptain_inputs_1 = require("./TeamToCaptain.inputs");
const Player_type_1 = require("../Player/Player.type");
const Team_type_1 = require("../Team/Team.type");
const League_1 = require("../Enums/League");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
let TeamToCaptain = class TeamToCaptain extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        /*
            Assign all values from your CreateTeamToCaptainInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], TeamToCaptain.prototype, "id", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Player_type_1.Player),
    (0, core_1.OneToOne)({ entity: () => Player_type_1.Player }),
    __metadata("design:type", Player_type_1.Player)
], TeamToCaptain.prototype, "player", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => Team_type_1.Team),
    (0, core_1.ManyToOne)(() => Team_type_1.Team),
    __metadata("design:type", Team_type_1.Team)
], TeamToCaptain.prototype, "team", void 0);
__decorate([
    (0, type_graphql_1.Field)(() => League_1.League, { defaultValue: League_1.League.UNKNOWN }),
    (0, core_1.Property)({ default: League_1.League.UNKNOWN }),
    __metadata("design:type", String)
], TeamToCaptain.prototype, "league", void 0);
TeamToCaptain = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    (0, core_1.Unique)({ properties: ["team", "league"] }),
    __metadata("design:paramtypes", [TeamToCaptain_inputs_1.TeamToCaptainInput])
], TeamToCaptain);
exports.TeamToCaptain = TeamToCaptain;
