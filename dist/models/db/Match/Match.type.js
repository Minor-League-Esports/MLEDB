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
exports.Match = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const Match_inputs_1 = require("./Match.inputs");
const Fixture_type_1 = require("../Fixture/Fixture.type");
const Season_type_1 = require("../Season/Season.type");
const Map_1 = require("../Enums/Map");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
let Match = class Match extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        this.fixtures = new core_1.Collection(this);
        /*
            Assign all values from your CreateMatchInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], Match.prototype, "id", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Date),
    __metadata("design:type", Date)
], Match.prototype, "from", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Date),
    __metadata("design:type", Date)
], Match.prototype, "to", void 0);
__decorate([
    (0, core_1.Property)({ columnType: "boolean" }),
    (0, type_graphql_1.Field)(() => Boolean),
    __metadata("design:type", Boolean)
], Match.prototype, "isDoubleHeader", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Season_type_1.Season, { fieldName: "season" }),
    (0, type_graphql_1.Field)(() => Season_type_1.Season),
    __metadata("design:type", Season_type_1.Season)
], Match.prototype, "season", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], Match.prototype, "matchNumber", void 0);
__decorate([
    (0, core_1.Property)({ default: Map_1.Map.CHAMPIONS_FIELD }),
    (0, type_graphql_1.Field)(() => Map_1.Map),
    __metadata("design:type", String)
], Match.prototype, "map", void 0);
__decorate([
    (0, core_1.OneToMany)(() => Fixture_type_1.Fixture, f => f.match),
    (0, type_graphql_1.Field)(() => [Fixture_type_1.Fixture]),
    __metadata("design:type", Object)
], Match.prototype, "fixtures", void 0);
Match = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    (0, core_1.Unique)({ properties: ["season", "matchNumber"] }),
    __metadata("design:paramtypes", [Match_inputs_1.MatchInput])
], Match);
exports.Match = Match;
