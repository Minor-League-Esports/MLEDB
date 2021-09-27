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
exports.ScrimRoleService = void 0;
const inversify_1 = require("inversify");
const ScrimRoleIds_1 = require("../../models/db/Enums/ScrimRoleIds");
const types_1 = require("../types");
let ScrimRoleService = class ScrimRoleService {
    async getScrimRole(scrim) {
        const role = await (await this.dhs.getMainServer()).roles.fetch(ScrimRoleIds_1.ScrimRoleIds[scrim.league]);
        return role !== null && role !== void 0 ? role : undefined;
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.DiscordHelperService),
    __metadata("design:type", Object)
], ScrimRoleService.prototype, "dhs", void 0);
ScrimRoleService = __decorate([
    (0, inversify_1.injectable)()
], ScrimRoleService);
exports.ScrimRoleService = ScrimRoleService;
