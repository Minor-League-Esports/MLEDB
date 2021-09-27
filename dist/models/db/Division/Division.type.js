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
exports.Division = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const Division_inputs_1 = require("./Division.inputs");
const Conference_1 = require("../Enums/Conference");
const Team_type_1 = require("../Team/Team.type");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
let Division = class Division extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        this.teams = new core_1.Collection(this);
        /*
            Assign all values from your CreateDivisionInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => String),
    __metadata("design:type", String)
], Division.prototype, "name", void 0);
__decorate([
    (0, core_1.Enum)(() => Conference_1.Conference),
    (0, type_graphql_1.Field)(() => Conference_1.Conference),
    __metadata("design:type", String)
], Division.prototype, "conference", void 0);
__decorate([
    (0, core_1.OneToMany)(() => Team_type_1.Team, team => team.division),
    (0, type_graphql_1.Field)(() => [Team_type_1.Team]),
    __metadata("design:type", Object)
], Division.prototype, "teams", void 0);
Division = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    __metadata("design:paramtypes", [Division_inputs_1.DivisionInput])
], Division);
exports.Division = Division;
