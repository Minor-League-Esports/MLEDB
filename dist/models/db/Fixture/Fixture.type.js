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
exports.Fixture = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const Fixture_inputs_1 = require("./Fixture.inputs");
const Team_type_1 = require("../Team/Team.type");
const Match_type_1 = require("../Match/Match.type");
const Series_type_1 = require("../Series/Series.type");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
let Fixture = class Fixture extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        this.series = new core_1.Collection(this);
        /*
            Assign all values from your CreateFixtureInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], Fixture.prototype, "id", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Team_type_1.Team),
    (0, type_graphql_1.Field)(() => Team_type_1.Team),
    __metadata("design:type", Team_type_1.Team)
], Fixture.prototype, "home", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Team_type_1.Team),
    (0, type_graphql_1.Field)(() => Team_type_1.Team),
    __metadata("design:type", Team_type_1.Team)
], Fixture.prototype, "away", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Match_type_1.Match),
    (0, type_graphql_1.Field)(() => Match_type_1.Match),
    __metadata("design:type", Match_type_1.Match)
], Fixture.prototype, "match", void 0);
__decorate([
    (0, core_1.Property)({ default: "" }),
    __metadata("design:type", String)
], Fixture.prototype, "channelId", void 0);
__decorate([
    (0, core_1.OneToMany)(() => Series_type_1.Series, s => s.fixture),
    (0, type_graphql_1.Field)(() => [Series_type_1.Series]),
    __metadata("design:type", Object)
], Fixture.prototype, "series", void 0);
Fixture = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    (0, core_1.Unique)({ properties: ["home", "away", "match"] }),
    __metadata("design:paramtypes", [Fixture_inputs_1.FixtureInput])
], Fixture);
exports.Fixture = Fixture;
