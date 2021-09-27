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
exports.PlayerAccountService = void 0;
const PlayerAccount_type_1 = require("../../models/db/PlayerAccount/PlayerAccount.type");
const inversify_1 = require("inversify");
const types_1 = require("../types");
const core_1 = require("@mikro-orm/core");
const Platform_1 = require("../../models/db/Enums/Platform");
let PlayerAccountService = class PlayerAccountService {
    async getAllPlayerAccounts(populate = false) {
        return this.orm.em.find(PlayerAccount_type_1.PlayerAccount, {}, { populate });
    }
    async getPlayerAccounts(q, populate = false) {
        return this.orm.em.find(PlayerAccount_type_1.PlayerAccount, Object.assign(q), { populate });
    }
    async getPlayerAccountById(id, populate = false) {
        return this.orm.em.findOneOrFail(PlayerAccount_type_1.PlayerAccount, { id }, { populate });
    }
    async getPlayerAccountsByMLEID(mleid) {
        const player = await this.playerService.getPlayerByMLEID(mleid, true);
        const accounts = await player.accounts.init();
        return accounts.getItems();
    }
    async getPlayerAccountsByDiscordId(discordId) {
        const player = await this.playerService.getPlayerByDiscordId(discordId);
        const accounts = await player.accounts.init();
        return accounts.getItems();
    }
    async getPlayerAccountsByPlatform(platform, populate = false) {
        return this.orm.em.find(PlayerAccount_type_1.PlayerAccount, { platform: platform }, { populate });
    }
    async getPlayerAccountByTrackerLink(trackerLink, populate = false) {
        return this.orm.em.findOne(PlayerAccount_type_1.PlayerAccount, { tracker: trackerLink }, { populate });
    }
    async getPlayerAccountByPlatformAndPlatformId(platform, platformId, populate = false) {
        return this.orm.em.findOne(PlayerAccount_type_1.PlayerAccount, { platformID: platformId, platform: platform }, { populate });
    }
    async createPlayerAccount(input) {
        const playerAccount = new PlayerAccount_type_1.PlayerAccount(input);
        // For non-Steam accounts, try to get account from Psyonix to confirm capitalization for console players
        // Don't do this for Epic accounts, since we need their platformId to be the Epic ID
        if (![Platform_1.Platform.STEAM, Platform_1.Platform.EPIC].includes(playerAccount.platform)) {
            const psyonixApiResponse = await this.psyonixService.getResponseByPlayerAccounts(playerAccount.platform, [playerAccount]);
            await this.ls.log(`Response: ${psyonixApiResponse}`);
            if (!psyonixApiResponse.users.length) {
                this.ls.error(`Error adding playerAccount, PsyonixService said account doesn't exist, platformId=${playerAccount.platformId}`);
                throw new Error(`Error adding playerAccount, PsyonixService said account doesn't exist, platformId=${playerAccount.platformId}`);
            }
            playerAccount.platformId = psyonixApiResponse.users[0].userName;
        }
        await this.orm.em.persistAndFlush([playerAccount]);
        return playerAccount;
    }
    async updatePlayerAccount(input, id) {
        let playerAccount = await this.orm.em.findOneOrFail(PlayerAccount_type_1.PlayerAccount, { id });
        playerAccount = Object.assign(playerAccount, input);
        await this.orm.em.persistAndFlush([playerAccount]);
        return playerAccount;
    }
    async getPlayerAccountByPlatformId(platformId, ignoreCase = false, populate = false) {
        // If ignoring case, find platformId without case insensitively (except if we're on steam, then find exact, because those are numbers)
        if (ignoreCase && !/^\d+$/.test(platformId)) {
            const qb = this.orm.em.createQueryBuilder(PlayerAccount_type_1.PlayerAccount);
            qb.select("*").where({ "lower(platform_id)": platformId.toLowerCase() }).limit(1);
            return qb.execute("get");
        }
        else {
            return this.orm.em.findOneOrFail(PlayerAccount_type_1.PlayerAccount, { platformId }, { populate });
        }
    }
};
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PlayerService),
    __metadata("design:type", Object)
], PlayerAccountService.prototype, "playerService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.ORM),
    __metadata("design:type", core_1.MikroORM)
], PlayerAccountService.prototype, "orm", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.PsyonixService),
    __metadata("design:type", Object)
], PlayerAccountService.prototype, "psyonixService", void 0);
__decorate([
    (0, inversify_1.inject)(types_1.TYPES.LogService),
    __metadata("design:type", Object)
], PlayerAccountService.prototype, "ls", void 0);
PlayerAccountService = __decorate([
    (0, inversify_1.injectable)()
], PlayerAccountService);
exports.PlayerAccountService = PlayerAccountService;
