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
exports.PlayerAccountResolver = void 0;
const type_graphql_1 = require("type-graphql");
const PlayerAccount_type_1 = require("./PlayerAccount.type");
const PlayerAccount_inputs_1 = require("./PlayerAccount.inputs");
const inversify_config_1 = require("../../../services/inversify.config");
const types_1 = require("../../../services/types");
let PlayerAccountResolver = class PlayerAccountResolver {
    // Return all instances of PlayerAccount
    async allPlayerAccounts() {
        return this.playerAccountService.getAllPlayerAccounts(true);
    }
    async playerAccount(id) {
        return this.playerAccountService.getPlayerAccountById(id, true);
    }
    async playerAccounts(q) {
        return this.playerAccountService.getPlayerAccounts(q, true);
    }
    async createPlayerAccount(data) {
        return this.playerAccountService.createPlayerAccount(data);
    }
    async updatePlayerAccount(data, id) {
        return this.playerAccountService.updatePlayerAccount(data, id);
    }
};
__decorate([
    (0, inversify_config_1.lazyInject)(types_1.TYPES.PlayerAccountService),
    __metadata("design:type", Object)
], PlayerAccountResolver.prototype, "playerAccountService", void 0);
__decorate([
    (0, type_graphql_1.Query)(() => [PlayerAccount_type_1.PlayerAccount]),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], PlayerAccountResolver.prototype, "allPlayerAccounts", null);
__decorate([
    (0, type_graphql_1.Query)(() => PlayerAccount_type_1.PlayerAccount),
    __param(0, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], PlayerAccountResolver.prototype, "playerAccount", null);
__decorate([
    (0, type_graphql_1.Query)(() => [PlayerAccount_type_1.PlayerAccount]),
    __param(0, (0, type_graphql_1.Arg)("q")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerAccount_inputs_1.PlayerAccountQuery]),
    __metadata("design:returntype", Promise)
], PlayerAccountResolver.prototype, "playerAccounts", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => PlayerAccount_type_1.PlayerAccount),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerAccount_inputs_1.PlayerAccountInput]),
    __metadata("design:returntype", Promise)
], PlayerAccountResolver.prototype, "createPlayerAccount", null);
__decorate([
    (0, type_graphql_1.Mutation)(() => PlayerAccount_type_1.PlayerAccount),
    __param(0, (0, type_graphql_1.Arg)("data")),
    __param(1, (0, type_graphql_1.Arg)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [PlayerAccount_inputs_1.PlayerAccountInput, Number]),
    __metadata("design:returntype", Promise)
], PlayerAccountResolver.prototype, "updatePlayerAccount", null);
PlayerAccountResolver = __decorate([
    (0, type_graphql_1.Resolver)(() => PlayerAccount_type_1.PlayerAccount)
], PlayerAccountResolver);
exports.PlayerAccountResolver = PlayerAccountResolver;
