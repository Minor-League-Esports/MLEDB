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
exports.CustomAuthChecker = void 0;
const AuthenticationTier_1 = require("../../db/Enums/AuthenticationTier");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
class _AuthChecker {
    constructor() {
        this.check = async ({ context }, roles) => {
            var _a;
            if (!((_a = context.user) === null || _a === void 0 ? void 0 : _a.discordId))
                return false;
            const user_tier = await this.authService.getPermissionLevelByDiscordId(context.user.discordId);
            if (roles.length === 0) {
                roles = [AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER];
            }
            const min_tier = roles.reduce((p, c) => {
                if (c < p) {
                    return c;
                }
                return p;
            }, AuthenticationTier_1.AuthenticationTier.COMMUNITY_MEMBER);
            return user_tier <= min_tier;
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.AuthenticationService),
    __metadata("design:type", Object)
], _AuthChecker.prototype, "authService", void 0);
const x = new _AuthChecker();
const _cac = x.check.bind(x);
exports.CustomAuthChecker = _cac;
