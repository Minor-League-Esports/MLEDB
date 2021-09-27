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
exports.EligibilityWorker = void 0;
const helpers_1 = require("../helpers");
const inversify_config_1 = require("../../services/inversify.config");
const types_1 = require("../../services/types");
class EligibilityWorker extends helpers_1.BaseWorker {
    constructor() {
        super();
        this.handler = async (job) => {
            const scrim = await this.ss.getScrimById(job.data.dbScrimId);
            for (const player of await this.ss.getPlayersFromScrim(scrim.id)) {
                await this.eds.createEligibilityData({
                    player: player.id,
                    scrim: scrim.id,
                    scrimPoints: await this.es.getModifiedScrimPoints(scrim.id, player.id)
                });
            }
        };
    }
    jobType() {
        return helpers_1.Jobs.ELIGIBILITY;
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EligibilityService),
    __metadata("design:type", Object)
], EligibilityWorker.prototype, "es", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EligibilityDataService),
    __metadata("design:type", Object)
], EligibilityWorker.prototype, "eds", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ScrimService),
    __metadata("design:type", Object)
], EligibilityWorker.prototype, "ss", void 0);
const _EligibilityWorker = new EligibilityWorker();
exports.EligibilityWorker = _EligibilityWorker;
