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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlayerHistoryResolver = void 0;
const type_graphql_1 = require("type-graphql");
const PlayerHistory_type_1 = require("./PlayerHistory.type");
const PlayerHistory_inputs_1 = require("./PlayerHistory.inputs");
const Player_resolver_1 = require("../Player/Player.resolver");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
let PlayerHistoryResolver = class PlayerHistoryResolver extends Player_resolver_1.PlayerCoreResolver {
    async playerHistories(q) {
        return this.playerHistoryService.getPlayerHistories(q, true);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerHistoryService),
    __metadata("design:type", Object)
], PlayerHistoryResolver.prototype, "playerHistoryService", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [PlayerHistory_type_1.PlayerHistory]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerHistory_inputs_1.PlayerHistoryQuery]),
    __metadata("design:returntype", Promise)
], PlayerHistoryResolver.prototype, "playerHistories", null);
PlayerHistoryResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => PlayerHistory_type_1.PlayerHistory)
], PlayerHistoryResolver);
exports.PlayerHistoryResolver = PlayerHistoryResolver;
