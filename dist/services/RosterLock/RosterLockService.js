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
exports.RosterLockService = void 0;
const inversify_1 = require("inversify");
const types_1 = require("../types");
const core_1 = require("@mikro-orm/core");
let RosterLockService = class RosterLockService {
    /**
     * Stores season or null returned from getCurrentSeason
     * if const seasonOrNull is a season object and the season's rosterLocked property is true, return true.
     */
    async isRosterLocked() {
        const seasonOrNull = await this.seasonService.getCurrentSeason();
        if (await this.cs.get("isLO")) {
            return false;
        }
        return !seasonOrNull || seasonOrNull.rosterLocked;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], RosterLockService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.SeasonService),
    __metadata("design:type", Object)
], RosterLockService.prototype, "seasonService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ContextService),
    __metadata("design:type", Object)
], RosterLockService.prototype, "cs", void 0);
RosterLockService = __decorate([
    (0, inversify_1.injectable)()
], RosterLockService);
exports.RosterLockService = RosterLockService;
