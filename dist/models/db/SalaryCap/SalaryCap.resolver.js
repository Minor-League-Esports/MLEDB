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
exports.SalaryCapResolver = void 0;
const type_graphql_1 = require("type-graphql");
const SalaryCap_type_1 = require("./SalaryCap.type");
const SalaryCap_inputs_1 = require("./SalaryCap.inputs");
const types_1 = require("../../../services/types");
const inversify_config_1 = require("../../../services/inversify.config");
const core_1 = require("@mikro-orm/core");
let SalaryCapResolver = class SalaryCapResolver {
    // Return all instances of SalaryCap
    async allSalaryCaps() {
        return await this.orm.em.find(SalaryCap_type_1.SalaryCap, {}, { populate: true });
    }
    async salaryCap(id) {
        return await this.orm.em.findOneOrFail(SalaryCap_type_1.SalaryCap, { id }, { populate: true });
    }
    async salaryCaps(q) {
        return await this.orm.em.find(SalaryCap_type_1.SalaryCap, Object.assign(q), { populate: true });
    }
    async createSalaryCap(data) {
        const salaryCap = new SalaryCap_type_1.SalaryCap(data);
        await this.orm.em.persistAndFlush([salaryCap]);
        return salaryCap;
    }
    async updateSalaryCap(data, id) {
        let salaryCap = await this.orm.em.findOneOrFail(SalaryCap_type_1.SalaryCap, { id });
        salaryCap = Object.assign(salaryCap, data);
        await this.orm.em.persistAndFlush([salaryCap]);
        return salaryCap;
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], SalaryCapResolver.prototype, "orm", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [SalaryCap_type_1.SalaryCap]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SalaryCapResolver.prototype, "allSalaryCaps", null);
__decorate([
    (0, type_graphql_1.Query)(() => SalaryCap_type_1.SalaryCap),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], SalaryCapResolver.prototype, "salaryCap", null);
__decorate([
    (0, type_graphql_1.Query)(() => [SalaryCap_type_1.SalaryCap]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SalaryCap_inputs_1.SalaryCapQuery]),
    __metadata("design:returntype", Promise)
], SalaryCapResolver.prototype, "salaryCaps", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => SalaryCap_type_1.SalaryCap),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SalaryCap_inputs_1.SalaryCapInput]),
    __metadata("design:returntype", Promise)
], SalaryCapResolver.prototype, "createSalaryCap", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => SalaryCap_type_1.SalaryCap),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [SalaryCap_inputs_1.SalaryCapInput, Number]),
    __metadata("design:returntype", Promise)
], SalaryCapResolver.prototype, "updateSalaryCap", null);
SalaryCapResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => SalaryCap_type_1.SalaryCap)
], SalaryCapResolver);
exports.SalaryCapResolver = SalaryCapResolver;
