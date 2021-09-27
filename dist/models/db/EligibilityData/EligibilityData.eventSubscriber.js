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
exports.EligibilityDataEventSubscriber = void 0;
const core_1 = require("@mikro-orm/core");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const EligibilityData_type_1 = require("./EligibilityData.type");
const date_fns_1 = require("date-fns");
let EligibilityDataEventSubscriber = class EligibilityDataEventSubscriber {
    getSubscribedEntities() {
        return [EligibilityData_type_1.EligibilityData];
    }
    async afterCreate(args) {
        var _a, _b;
        const player = await this.ps.getPlayerById((_b = (_a = args.entity.player) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : args.entity.player, ["team"]);
        console.log(player);
        if (player.team.division.name !== "Meta") {
            return;
        }
        const cutoffDate = await this.es.getCutoffDate();
        const now = (0, date_fns_1.addMinutes)(new Date(), 1);
        const playerIsEligible = await this.es.isEligibleAtLeastOnceWithinInterval(player, cutoffDate, now, { addPoints: [args.entity] });
        if (!playerIsEligible) {
            return;
        }
        const playerWasEligibleAtDraft = await this.es.isEligibleAtLeastOnceWithinInterval(player, await this.es.getCutoffDate(this.es.draftLockCutoffTimestamp), this.es.draftLockCutoffTimestamp);
        if (playerWasEligibleAtDraft) {
            return;
        }
        const playerWasEligibleBetweenDraftAndNow = await this.es.isEligibleAtLeastOnceWithinInterval(player, new Date(this.es.draftLockCutoffTimestamp), new Date());
        if (playerWasEligibleBetweenDraftAndNow) {
            return;
        }
        new Promise((resolve, reject) => {
            core_1.RequestContext.create(this.orm.em, async () => {
                try {
                    await this.transactionService.releasePlayer(player, "Waivers");
                    resolve();
                }
                catch (e) {
                    reject(e);
                }
            });
        });
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.EligibilityService),
    __metadata("design:type", Object)
], EligibilityDataEventSubscriber.prototype, "es", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], EligibilityDataEventSubscriber.prototype, "ps", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TransactionService),
    __metadata("design:type", Object)
], EligibilityDataEventSubscriber.prototype, "transactionService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], EligibilityDataEventSubscriber.prototype, "orm", void 0);
EligibilityDataEventSubscriber = __decorate([
    (0, core_1.Subscriber)()
], EligibilityDataEventSubscriber);
exports.EligibilityDataEventSubscriber = EligibilityDataEventSubscriber;
