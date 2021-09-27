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
exports.Scrim = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const Scrim_inputs_1 = require("./Scrim.inputs");
const Player_type_1 = require("../Player/Player.type");
const ScrimType_1 = require("../Enums/ScrimType");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
const Mode_1 = require("../Enums/Mode");
const Series_type_1 = require("../Series/Series.type");
let Scrim = class Scrim extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        /*
            Assign all values from your CreateScrimInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], Scrim.prototype, "id", void 0);
__decorate([
    (0, core_1.Enum)(() => Mode_1.Mode),
    (0, type_graphql_1.Field)(() => Mode_1.Mode),
    __metadata("design:type", String)
], Scrim.prototype, "mode", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Player_type_1.Player),
    (0, type_graphql_1.Field)(() => Player_type_1.Player),
    __metadata("design:type", Player_type_1.Player)
], Scrim.prototype, "author", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => Player_type_1.Player),
    (0, type_graphql_1.Field)(() => Player_type_1.Player),
    __metadata("design:type", Player_type_1.Player)
], Scrim.prototype, "host", void 0);
__decorate([
    (0, core_1.Enum)(() => ScrimType_1.ScrimType),
    (0, type_graphql_1.Field)(() => ScrimType_1.ScrimType),
    __metadata("design:type", String)
], Scrim.prototype, "type", void 0);
__decorate([
    (0, core_1.Property)({ columnType: "integer" }),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], Scrim.prototype, "baseScrimPoints", void 0);
__decorate([
    (0, core_1.OneToOne)({ entity: () => Series_type_1.Series, mappedBy: s => s.scrim }),
    (0, type_graphql_1.Field)(() => Series_type_1.Series),
    __metadata("design:type", Series_type_1.Series)
], Scrim.prototype, "series", void 0);
Scrim = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    __metadata("design:paramtypes", [Scrim_inputs_1.ScrimInput])
], Scrim);
exports.Scrim = Scrim;
