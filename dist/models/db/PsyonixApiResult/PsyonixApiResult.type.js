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
exports.PsyonixApiResult = void 0;
const type_graphql_1 = require("type-graphql");
const core_1 = require("@mikro-orm/core");
const PlayerAccount_type_1 = require("../PlayerAccount/PlayerAccount.type");
let PsyonixApiResult = class PsyonixApiResult {
    constructor(input) {
        /*
            Assign all values from your CreatePsyonixApiResultInput here
        */
        Object.assign(this, input);
    }
};
__decorate([
    (0, core_1.PrimaryKey)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PsyonixApiResult.prototype, "id", void 0);
__decorate([
    (0, core_1.ManyToOne)(() => PlayerAccount_type_1.PlayerAccount),
    (0, type_graphql_1.Field)(() => PlayerAccount_type_1.PlayerAccount),
    __metadata("design:type", PlayerAccount_type_1.PlayerAccount)
], PsyonixApiResult.prototype, "playerAccount", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Date),
    __metadata("design:type", Date)
], PsyonixApiResult.prototype, "timestamp", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PsyonixApiResult.prototype, "playlist", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PsyonixApiResult.prototype, "tier", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PsyonixApiResult.prototype, "division", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PsyonixApiResult.prototype, "skill", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PsyonixApiResult.prototype, "matchesPlayed", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PsyonixApiResult.prototype, "winStreak", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PsyonixApiResult.prototype, "sigma", void 0);
__decorate([
    (0, core_1.Property)(),
    (0, type_graphql_1.Field)(() => Number),
    __metadata("design:type", Number)
], PsyonixApiResult.prototype, "mu", void 0);
PsyonixApiResult = __decorate([
    (0, core_1.Entity)(),
    (0, type_graphql_1.ObjectType)(),
    __metadata("design:paramtypes", [Object])
], PsyonixApiResult);
exports.PsyonixApiResult = PsyonixApiResult;
