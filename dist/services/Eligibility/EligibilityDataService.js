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
exports.EligibilityDataService = void 0;
const core_1 = require("@mikro-orm/core");
const inversify_1 = require("inversify");
const EligibilityData_type_1 = require("../../models/db/EligibilityData/EligibilityData.type");
const types_1 = require("../types");
let EligibilityDataService = class EligibilityDataService {
    async getAllEligibilityData(populate) {
        return this.orm.em.find(EligibilityData_type_1.EligibilityData, {}, { populate });
    }
    async getEligibilityDataById(id, populate) {
        return this.orm.em.findOneOrFail(EligibilityData_type_1.EligibilityData, { id }, { populate });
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
    async getEligibilityDatas(q, populate) {
        return this.orm.em.find(EligibilityData_type_1.EligibilityData, q, { populate });
    }
    async getCutoffDateForPlayer(playerId, asOf) {
        const em = this.orm.em;
        const result = await em.execute(`
        SELECT created_at + interval '30 days' as "Cutoff Date", sum_points as "Total Points"
        FROM (
                 SELECT eligibility_data.*, SUM(SCRIM_POINTS) OVER (order by created_at desc) as sum_points
                 FROM eligibility_data
                 WHERE eligibility_data.player_id = ${playerId} AND CREATED_AT >= '${asOf.toISOString()}'
                ORDER BY CREATED_AT DESC
             ) ED
        WHERE PLAYER_ID = ${playerId}
            AND SUM_POINTS >= 30
        ORDER BY ED.created_at DESC LIMIT 1;
        `);
        if (result.length) {
            return [result[0]["Cutoff Date"], result[0]["Total Points"]];
        }
        else {
            return [];
        }
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], EligibilityDataService.prototype, "orm", void 0);
EligibilityDataService = __decorate([
    (0, inversify_1.injectable)()
], EligibilityDataService);
exports.EligibilityDataService = EligibilityDataService;
