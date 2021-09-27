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
exports.TeamToCaptainEventSubscriber = void 0;
const core_1 = require("@mikro-orm/core");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
const TeamToCaptain_type_1 = require("./TeamToCaptain.type");
const FranchiseStaff_1 = require("../Enums/FranchiseStaff");
let TeamToCaptainEventSubscriber = class TeamToCaptainEventSubscriber {
    getSubscribedEntities() {
        return [TeamToCaptain_type_1.TeamToCaptain];
    }
    async afterCreate(args) {
        var _a;
        const entity = await args.em.populate(args.entity, "player");
        const teamEmoji = await this.brandingService.getEmoji(args.entity.team.name);
        await this.transactionNotificationService.sendTransactionNotification(`${teamEmoji} <@${(_a = entity.player) === null || _a === void 0 ? void 0 : _a.discordId}> has become a ${entity.team.name} Captain`);
        await this.transactionUpdateService.updatePlayerFranchiseRoles(entity.player, entity.team, FranchiseStaff_1.FranchiseStaff.CAPTAIN);
    }
    async beforeDelete(args) {
        var _a;
        const entity = await args.em.populate(args.entity, "player");
        const teamEmoji = await this.brandingService.getEmoji(entity.player.team.name);
        await this.transactionNotificationService.sendTransactionNotification(`${teamEmoji} <@${(_a = entity.player) === null || _a === void 0 ? void 0 : _a.discordId}> has stepped down as ${entity.player.team.name} Captain`);
        await this.transactionUpdateService.updatePlayerFranchiseRoles(entity.player, entity.team, FranchiseStaff_1.FranchiseStaff.CAPTAIN);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.BrandingService),
    __metadata("design:type", Object)
], TeamToCaptainEventSubscriber.prototype, "brandingService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TransactionNotificationService),
    __metadata("design:type", Object)
], TeamToCaptainEventSubscriber.prototype, "transactionNotificationService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], TeamToCaptainEventSubscriber.prototype, "playerService", void 0);
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.TransactionUpdateService),
    __metadata("design:type", Object)
], TeamToCaptainEventSubscriber.prototype, "transactionUpdateService", void 0);
TeamToCaptainEventSubscriber = __decorate([
    (0, core_1.Subscriber)()
], TeamToCaptainEventSubscriber);
exports.TeamToCaptainEventSubscriber = TeamToCaptainEventSubscriber;
