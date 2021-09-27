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
exports.StreamEvent = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const StreamEvent_inputs_1 = require("./StreamEvent.inputs");
const Series_type_1 = require("../Series/Series.type");
const StreamType_1 = require("../Enums/StreamType");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
let StreamEvent = class StreamEvent extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        /*
            Assign all values from your CreateStreamEventInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], StreamEvent.prototype, "id", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => String),
    __metadata("design:type", String)
], StreamEvent.prototype, "channel", void 0);
__decorate([
    (0, core_1.OneToOne)({ nullable: true, entity: () => Series_type_1.Series }),
    (0, type_graphql_1.Field)(() => Series_type_1.Series, { nullable: true }),
    __metadata("design:type", Series_type_1.Series)
], StreamEvent.prototype, "series", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Date),
    __metadata("design:type", Date)
], StreamEvent.prototype, "event_time", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => String),
    __metadata("design:type", String)
], StreamEvent.prototype, "description", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => StreamType_1.StreamType),
    __metadata("design:type", String)
], StreamEvent.prototype, "format", void 0);
__decorate([
    (0, core_1.Property)({ nullable: true }),
    (0, type_graphql_1.Field)(() => String),
    __metadata("design:type", String)
], StreamEvent.prototype, "discordId", void 0);
StreamEvent = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    __metadata("design:paramtypes", [StreamEvent_inputs_1.StreamEventInput])
], StreamEvent);
exports.StreamEvent = StreamEvent;
