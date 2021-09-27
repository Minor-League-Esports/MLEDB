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
exports.EligibilityDataResolver = void 0;
const type_graphql_1 = require("type-graphql");
const EligibilityData_type_1 = require("./EligibilityData.type");
const EligibilityData_inputs_1 = require("./EligibilityData.inputs");
const types_1 = require("../../../services/types");
const inversify_config_1 = require("../../../services/inversify.config");
const core_1 = require("@mikro-orm/core");
let EligibilityDataResolver = class EligibilityDataResolver {
    // Return all instances of EligibilityData
    async allEligibilityData() {
        return await this.orm.em.find(EligibilityData_type_1.EligibilityData, {}, { populate: true });
    }
    async eligibilityData(id) {
        return await this.orm.em.findOneOrFail(EligibilityData_type_1.EligibilityData, { id }, { populate: true });
    }
    async eligibilityDatas(q) {
        return await this.orm.em.find(EligibilityData_type_1.EligibilityData, Object.assign(q), { populate: true });
    }
    async createEligibilityData(data) {
        const eligibilityData = new EligibilityData_type_1.EligibilityData(data);
        await this.orm.em.persistAndFlush([eligibilityData]);
        return eligibilityData;
    }
    async updateEligibilityData(data, id) {
        let eligibilityData = await this.orm.em.findOneOrFail(EligibilityData_type_1.EligibilityData, { id });
        eligibilityData = Object.assign(eligibilityData, data);
        await this.orm.em.persistAndFlush([eligibilityData]);
        return eligibilityData;
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], EligibilityDataResolver.prototype, "orm", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [EligibilityData_type_1.EligibilityData]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], EligibilityDataResolver.prototype, "allEligibilityData", null);
__decorate([
    (0, type_graphql_1.Query)(() => EligibilityData_type_1.EligibilityData),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], EligibilityDataResolver.prototype, "eligibilityData", null);
__decorate([
    (0, type_graphql_1.Query)(() => [EligibilityData_type_1.EligibilityData]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [EligibilityData_inputs_1.EligibilityDataQuery]),
    __metadata("design:returntype", Promise)
], EligibilityDataResolver.prototype, "eligibilityDatas", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => EligibilityData_type_1.EligibilityData),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [EligibilityData_inputs_1.EligibilityDataInput]),
    __metadata("design:returntype", Promise)
], EligibilityDataResolver.prototype, "createEligibilityData", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => EligibilityData_type_1.EligibilityData),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [EligibilityData_inputs_1.EligibilityDataInput, Number]),
    __metadata("design:returntype", Promise)
], EligibilityDataResolver.prototype, "updateEligibilityData", null);
EligibilityDataResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => EligibilityData_type_1.EligibilityData)
], EligibilityDataResolver);
exports.EligibilityDataResolver = EligibilityDataResolver;
