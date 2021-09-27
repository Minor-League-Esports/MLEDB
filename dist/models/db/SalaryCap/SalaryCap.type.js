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
exports.SalaryCap = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const SalaryCap_inputs_1 = require("./SalaryCap.inputs");
const League_1 = require("../Enums/League");
const BaseEntity_type_1 = require("../BaseEntity/BaseEntity.type");
let SalaryCap = class SalaryCap extends BaseEntity_type_1.BaseEntity {
    constructor(input) {
        super();
        /*
            Assign all values from your CreateSalaryCapInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => League_1.League),
    __metadata("design:type", String)
], SalaryCap.prototype, "league", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], SalaryCap.prototype, "maxSalary", void 0);
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], SalaryCap.prototype, "id", void 0);
SalaryCap = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    (0, core_1.Unique)({ properties: ["league"] }),
    __metadata("design:paramtypes", [SalaryCap_inputs_1.SalaryCapInput])
], SalaryCap);
exports.SalaryCap = SalaryCap;
