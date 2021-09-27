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
exports.DivisionService = void 0;
const inversify_1 = require("inversify");
const Division_type_1 = require("../../models/db/Division/Division.type");
const core_1 = require("@mikro-orm/core");
const types_1 = require("../types");
let DivisionService = class DivisionService {
    async getAllDivisions(populate = false) {
        return this.orm.em.find(Division_type_1.Division, {}, { populate });
    }
    async getDivisionByName(divisionName, populate = false) {
        return this.orm.em.findOneOrFail(Division_type_1.Division, { name: divisionName }, { populate });
    }
    async getDivisions(query, populate = false) {
        return this.orm.em.find(Division_type_1.Division, query, { populate });
    }
    async createDivision(input) {
        const division = new Division_type_1.Division(input);
        await this.orm.em.persistAndFlush([division]);
        return division;
    }
    async updateDivision(input, name) {
        let division = await this.orm.em.findOneOrFail(Division_type_1.Division, { name });
        division = Object.assign(division, input);
        await this.orm.em.persistAndFlush([division]);
        return division;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], DivisionService.prototype, "orm", void 0);
DivisionService = __decorate([
    (0, inversify_1.injectable)()
], DivisionService);
exports.DivisionService = DivisionService;
