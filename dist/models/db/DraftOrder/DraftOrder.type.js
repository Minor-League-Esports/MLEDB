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
exports.DraftOrder = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
const Season_type_1 = require("../Season/Season.type");
const Team_type_1 = require("../Team/Team.type");
const League_1 = require("../Enums/League");
let DraftOrder = class DraftOrder extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        /*
            Assign all values from your CreateDraftOrderInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], DraftOrder.prototype, "id", void 0);
__decorate([
    (0, core_1.ManyToOne)(),
    (0, type_graphql_1.Field)(() => Season_type_1.Season),
    __metadata("design:type", Season_type_1.Season)
], DraftOrder.prototype, "season", void 0);
__decorate([
    (0, core_1.ManyToOne)(),
    (0, type_graphql_1.Field)(() => Team_type_1.Team),
    __metadata("design:type", Team_type_1.Team)
], DraftOrder.prototype, "originalTeam", void 0);
__decorate([
    (0, core_1.ManyToOne)(),
    (0, type_graphql_1.Field)(() => Team_type_1.Team),
    __metadata("design:type", Team_type_1.Team)
], DraftOrder.prototype, "team", void 0);
__decorate([
    (0, core_1.Enum)(() => League_1.League),
    (0, type_graphql_1.Field)(() => League_1.League),
    __metadata("design:type", String)
], DraftOrder.prototype, "league", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], DraftOrder.prototype, "round", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], DraftOrder.prototype, "pick", void 0);
DraftOrder = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    (0, core_1.Unique)({ properties: ["season", "league", "round", "pick"] }),
    __metadata("design:paramtypes", [Object])
], DraftOrder);
exports.DraftOrder = DraftOrder;
