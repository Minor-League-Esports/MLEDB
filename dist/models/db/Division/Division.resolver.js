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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DivisionResolver = void 0;
const type_graphql_1 = require("type-graphql");
const Division_type_1 = require("./Division.type");
const Division_inputs_1 = require("./Division.inputs");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
let DivisionResolver = class DivisionResolver {
    // Return all instances of Division
    async allDivisions() {
        return this.divisionService.getAllDivisions();
    }
    async division(name) {
        return this.divisionService.getDivisionByName(name, true);
    }
    async divisions(q) {
        return this.divisionService.getDivisions(q, true);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.DivisionService),
    __metadata("design:type", Object)
], DivisionResolver.prototype, "divisionService", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [Division_type_1.Division]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], DivisionResolver.prototype, "allDivisions", null);
__decorate([
    (0, type_graphql_1.Query)(() => Division_type_1.Division),
    __param(0, (0, type_graphql_1.Arg)("name")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", Promise)
], DivisionResolver.prototype, "division", null);
__decorate([
    (0, type_graphql_1.Query)(() => [Division_type_1.Division]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Division_inputs_1.DivisionQuery]),
    __metadata("design:returntype", Promise)
], DivisionResolver.prototype, "divisions", null);
DivisionResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => Division_type_1.Division)
], DivisionResolver);
exports.DivisionResolver = DivisionResolver;
