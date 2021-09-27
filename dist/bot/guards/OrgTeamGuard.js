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
exports.OrgTeamGuard = void 0;
const inversify_config_1 = require("../../services/inversify.config");
const types_1 = require("../../services/types");
class _OrgTeamGuard {
    Init(orgTeams) {
        return async ([message], client, next) => {
            try {
                const player = await this.ps.getPlayerByDiscordId(message.author.id);
                const teams = await this.ps.getOrgTeams(player);
                if (teams.some(t => orgTeams.includes(t))) {
                    await next();
                }
                else {
                    // Admin override
                    const authorAuthTier = await this.authService.getPermissionLevelByDiscordId(message.author.id);
                    if (authorAuthTier === 0) {
                        await next();
                    }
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
    (0, inversify_config_1.lazyInject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], _OrgTeamGuard.prototype, "ls", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], _OrgTeamGuard.prototype, "ps", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.AuthenticationService),
    __metadata("design:type", Object)
], _OrgTeamGuard.prototype, "authService", void 0);
const guard = new _OrgTeamGuard();
exports.OrgTeamGuard = guard.Init.bind(guard);
