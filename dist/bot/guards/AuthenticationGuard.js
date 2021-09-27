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
exports.AuthenticationGuard = void 0;
const types_1 = require("../../services/types");
const inversify_config_1 = require("../../services/inversify.config");
class AuthGuard {
    Init(minTier) {
        return async ([message], client, next) => {
            try {
                const authorAuthTier = await this.authService.getPermissionLevelByDiscordId(message.author.id);
                if (authorAuthTier <= minTier) {
                    await next();
                }
            }
            catch (e) {
                if (!(e instanceof Error))
                    throw e;
                await this.ls.warn(e.message);
            }
        };
    }
}
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.AuthenticationService),
    __metadata("design:type", Object)
], AuthGuard.prototype, "authService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], AuthGuard.prototype, "ls", void 0);
const guard = new AuthGuard();
exports.AuthenticationGuard = guard.Init.bind(guard);
