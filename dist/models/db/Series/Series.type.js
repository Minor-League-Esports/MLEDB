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
exports.Series = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const Series_inputs_1 = require("./Series.inputs");
const League_1 = require("../Enums/League");
const Fixture_type_1 = require("../Fixture/Fixture.type");
const StreamEvent_type_1 = require("../StreamEvent/StreamEvent.type");
const SeriesReplay_type_1 = require("../SeriesReplay/SeriesReplay.type");
const Scrim_type_1 = require("../Scrim/Scrim.type");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
const Mode_1 = require("../Enums/Mode");
let Series = 
// TODO: Ensure that either a fixture or scrim ID exists ?
class Series extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        this.replays = new core_1.Collection(this);
        /*
            Assign all values from your CreateSeriesInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], Series.prototype, "id", void 0);
__decorate([
    (0, core_1.Property)({ default: League_1.League.UNKNOWN }),
    (0, type_graphql_1.Field)(() => League_1.League),
    __metadata("design:type", String)
], Series.prototype, "league", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => Date, { nullable: true }),
    __metadata("design:type", Date)
], Series.prototype, "submission_timestamp", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => Date, { nullable: true }),
    __metadata("design:type", Date)
], Series.prototype, "scheduled_time", void 0);
__decorate([
    (0, core_1.Property)({ default: false, columnType: "boolean" }),
    (0, type_graphql_1.Field)(() => Boolean),
    __metadata("design:type", Boolean)
], Series.prototype, "fullNcp", void 0);
__decorate([
    (0, core_1.Enum)(() => Mode_1.Mode),
    (0, type_graphql_1.Field)(() => Mode_1.Mode),
    __metadata("design:type", String)
], Series.prototype, "mode", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Fixture_type_1.Fixture, { nullable: true }),
    (0, type_graphql_1.Field)(() => Fixture_type_1.Fixture, { nullable: true }),
    __metadata("design:type", Fixture_type_1.Fixture)
], Series.prototype, "fixture", void 0);
__decorate([
    (0, core_1.OneToOne)({ entity: () => Scrim_type_1.Scrim, nullable: true, owner: true }),
    (0, type_graphql_1.Field)(() => Scrim_type_1.Scrim, { nullable: true }),
    __metadata("design:type", Scrim_type_1.Scrim)
], Series.prototype, "scrim", void 0);
__decorate([
    (0, core_1.OneToOne)({ nullable: true, entity: () => StreamEvent_type_1.StreamEvent, mappedBy: se => se.series }),
    (0, type_graphql_1.Field)(() => StreamEvent_type_1.StreamEvent, { nullable: true }),
    __metadata("design:type", StreamEvent_type_1.StreamEvent)
], Series.prototype, "stream_event", void 0);
__decorate([
    (0, core_1.OneToMany)(() => SeriesReplay_type_1.SeriesReplay, sr => sr.series),
    (0, type_graphql_1.Field)(() => [SeriesReplay_type_1.SeriesReplay]),
    __metadata("design:type", Object)
], Series.prototype, "replays", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => String, { nullable: true }),
    __metadata("design:type", String)
], Series.prototype, "stream_event_message_id", void 0);
Series = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    (0, core_1.Unique)({ properties: ["league", "fixture", "mode"] })
    // TODO: Ensure that either a fixture or scrim ID exists ?
    ,
    __metadata("design:paramtypes", [Series_inputs_1.SeriesInput])
], Series);
exports.Series = Series;
